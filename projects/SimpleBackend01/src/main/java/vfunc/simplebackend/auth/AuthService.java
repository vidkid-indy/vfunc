// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.auth;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;
import java.util.regex.Pattern;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vfunc.simplebackend.api.ApiException;
import vfunc.simplebackend.common.RateLimiter;
import vfunc.simplebackend.common.Resettable;
import vfunc.simplebackend.config.AppProperties;
import vfunc.simplebackend.content.ConfigService;
import vfunc.simplebackend.data.ContentMapper;
import vfunc.simplebackend.data.UserMapper;
import vfunc.simplebackend.data.UserMapper.UserRow;

/**
 * Accounts: sign in, register, reset a lost password, change one's own data. The rules are those of
 * the mock server (js/mock/handlers/auth.js, profile.js) and, where the mock was lenient, stricter:
 * a wrong id and a wrong password look the same (and take the same time), a locked account stays
 * locked for the right password too, the state of an account is told only to someone who knows the
 * password, and nothing here ever returns a password or a hash.
 */
@Service
public class AuthService implements Resettable {

    private static final Pattern USER_ID = Pattern.compile("^[A-Za-z0-9]{4,16}$");
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final int MAX_FIELD = 200;

    private final UserMapper users;
    private final ContentMapper content;
    private final ConfigService config;
    private final PasswordEncoder encoder;
    private final OtpService otp;
    private final UserSessions sessions;
    private final RateLimiter limiter;
    private final AppProperties properties;

    /** Failed sign-ins for ids that do not exist: they get locked like real ones, so a lock tells nothing. */
    private final Map<String, long[]> ghosts = new ConcurrentHashMap<>();
    private final String dummyHash;

    public AuthService(UserMapper users, ContentMapper content, ConfigService config, PasswordEncoder encoder,
                       OtpService otp, UserSessions sessions, RateLimiter limiter, AppProperties properties) {
        this.users = users;
        this.content = content;
        this.config = config;
        this.encoder = encoder;
        this.otp = otp;
        this.sessions = sessions;
        this.limiter = limiter;
        this.properties = properties;
        this.dummyHash = encoder.encode("not-a-real-password");
    }

    private void limit(String ip) {
        limiter.check("auth-ip:" + ip, properties.limits().authPerMinute(), Duration.ofMinutes(1));
    }

    public void log(SessionUser user, String ip, String action, String menu, String detail) {
        content.log(user == null ? null : user.id(), user == null ? null : user.name(), ip == null ? "" : ip,
                action, menu, detail, LocalDateTime.now());
    }

    /** Checks the account and returns who signed in; the caller starts the session. */
    public SessionUser login(String userIdIn, String password, String ip) {
        limit(ip);
        String id = userIdIn == null ? "" : userIdIn;
        boolean sane = !id.isEmpty() && id.length() <= 64 && password != null && password.length() <= 200;
        UserRow user = sane ? users.find(id) : null;
        if (user != null && !user.userId.equals(id)) {
            user = null; // a database that ignores case must not let "ADMIN" in as "admin"
        }
        int failLimit = config.getInt("LOGIN_FAIL_LIMIT", 5);
        int lockMinutes = config.getInt("LOGIN_LOCK_MINUTES", 10);
        LocalDateTime now = LocalDateTime.now();

        if (user == null) {
            encoder.matches(password == null ? "" : password, dummyHash); // the same time as a real check
            ghostFail(sane ? id : "?", failLimit, lockMinutes);
            throw new ApiException(401, "BAD_LOGIN", "The user id or the password is wrong.");
        }
        if (user.lockedUntil != null && user.lockedUntil.isAfter(now)) {
            throw new ApiException(423, "LOCKED", "The account is locked for a while.");
        }
        if (!encoder.matches(password, user.passwordHash)) {
            int fails = user.loginFailCount + 1;
            if (fails >= failLimit) {
                users.setFailures(id, 0, now.plusMinutes(lockMinutes));
            } else {
                users.setFailures(id, fails, null);
            }
            log(null, ip, "LOGIN_FAIL", null, "Wrong password for " + id);
            throw new ApiException(401, "BAD_LOGIN", "The user id or the password is wrong.");
        }
        if (!"ACTIVE".equals(user.status)) { // told only after the right password
            throw new ApiException(403, "PENDING".equals(user.status) ? "PENDING" : "NOT_ACTIVE",
                    "The account is not active (" + user.status + ").");
        }
        users.loginOk(id, now);
        SessionUser signedIn = new SessionUser(user.userId, user.userName, user.email, users.roles(id));
        log(signedIn, ip, "LOGIN", null, "Signed in");
        return signedIn;
    }

    private void ghostFail(String id, int failLimit, int lockMinutes) {
        if (ghosts.size() > 10000) {
            ghosts.clear();
        }
        long nowMs = System.currentTimeMillis();
        long[] state = ghosts.computeIfAbsent(id, k -> new long[2]);
        synchronized (state) {
            if (state[1] > nowMs) {
                throw new ApiException(423, "LOCKED", "The account is locked for a while.");
            }
            state[0] += 1;
            if (state[0] >= failLimit) {
                state[0] = 0;
                state[1] = nowMs + lockMinutes * 60000L;
            }
        }
    }

    /** The user as the database has them now (name, e-mail and roles may have changed since the sign-in). */
    public SessionUser current(SessionUser fromSession) {
        UserRow user = users.find(fromSession.id());
        if (user == null || !"ACTIVE".equals(user.status)) {
            return null;
        }
        return new SessionUser(user.userId, user.userName, user.email, users.roles(user.userId));
    }

    /** A new account with the role "user", waiting for approval unless the settings say otherwise. */
    @Transactional
    public Map<String, Object> register(Map<String, Object> p, String ip) {
        limit(ip);
        String id = text(p.get("userId"));
        String name = text(p.get("name")).trim();
        String email = text(p.get("email")).trim();
        String password = text(p.get("password"));
        if (!USER_ID.matcher(id).matches()) {
            throw new ApiException(400, "BAD_USER_ID", "The user id is 4 to 16 letters and numbers.");
        }
        if (name.isEmpty() || name.length() > 50) {
            throw new ApiException(400, "NAME_REQUIRED", "The name is required (50 letters at most).");
        }
        if (!email.isEmpty() && (email.length() > MAX_FIELD || !EMAIL.matcher(email).matches())) {
            throw new ApiException(400, "BAD_VALUE", "The e-mail is not right.");
        }
        if (!Boolean.TRUE.equals(p.get("agreeTerms")) || !Boolean.TRUE.equals(p.get("agreePrivacy"))) {
            throw new ApiException(400, "AGREE_REQUIRED", "The terms and the privacy policy must be accepted.");
        }
        failIfBroken(password, text(p.get("passwordConfirm")), true);
        if (users.find(id) != null) {
            throw new ApiException(409, "DUPLICATE_ID", "That user id is taken.");
        }
        String status = "true".equals(config.get("AUTO_APPROVE_USER", "false")) ? "ACTIVE" : "PENDING";
        LocalDateTime now = LocalDateTime.now();
        users.insert(id, encoder.encode(password), name, status, email.isEmpty() ? null : email, now);
        users.addRole(id, "R_USER");
        users.addAgreement(id, "TERMS", "Y", "1.0", now);
        users.addAgreement(id, "PRIVACY", "Y", "1.0", now);
        users.addAgreement(id, "MARKETING", Boolean.TRUE.equals(p.get("agreeMarketing")) ? "Y" : "N", "1.0", now);
        users.addAgreement(id, "NIGHT_MARKETING", Boolean.TRUE.equals(p.get("agreeNight")) ? "Y" : "N", "1.0", now);
        return Map.of("userId", id, "status", status);
    }

    /** A new password after the ticket of a verified one-time code for that user id. */
    public void resetPassword(Map<String, Object> p, String ip) {
        limit(ip);
        String id = text(p.get("userId"));
        failIfBroken(text(p.get("newPassword")), text(p.get("passwordConfirm")), true); // before the ticket is spent
        if (!otp.takeTicket(id, text(p.get("ticket")))) {
            throw new ApiException(403, "BAD_TICKET", "The verification is missing or has expired.");
        }
        UserRow user = users.find(id);
        if (user == null || !user.userId.equals(id)) {
            throw new ApiException(404, "NO_USER", "There is no such account.");
        }
        users.password(id, encoder.encode(text(p.get("newPassword"))));
        sessions.invalidateOthers(id, null); // every session of the account ends
        log(null, ip, "PASSWORD_RESET", null, "Password reset for " + id);
    }

    /**
     * Name and e-mail of the signed-in user; with a new password also the password, which needs the current
     * one, the rules, and the ticket of a one-time code for this user. Returns the user as saved and tells
     * through `passwordChanged` whether the other sessions of the account must end.
     */
    public SessionUser saveMe(SessionUser me, Map<String, Object> p, String ip, boolean[] passwordChanged) {
        String name = text(p.get("name")).trim();
        String email = text(p.get("email")).trim();
        if (name.isEmpty() || name.length() > 50) {
            throw new ApiException(400, "NAME_REQUIRED", "The name is required (50 letters at most).");
        }
        if (!email.isEmpty() && (email.length() > MAX_FIELD || !EMAIL.matcher(email).matches())) {
            throw new ApiException(400, "BAD_VALUE", "The e-mail is not right.");
        }
        String current = text(p.get("currentPassword"));
        String next = text(p.get("newPassword"));
        boolean changing = !current.isEmpty() || !next.isEmpty();
        String newHash = null;
        if (changing) {
            limit(ip);
            UserRow user = users.find(me.id());
            if (current.length() > 200 || user == null || !encoder.matches(current, user.passwordHash)) {
                throw new ApiException(403, "WRONG_PASSWORD", "The current password is wrong.");
            }
            failIfBroken(next, text(p.get("passwordConfirm")), true);
            if (next.equals(current)) {
                throw new ApiException(400, "SAME_PASSWORD", "The new password is the old one.");
            }
            if (!otp.takeTicket(me.id(), text(p.get("ticket")))) {
                throw new ApiException(403, "BAD_TICKET", "The verification is missing or has expired.");
            }
            newHash = encoder.encode(next);
        }
        users.profile(me.id(), name, email.isEmpty() ? null : email);
        if (newHash != null) {
            users.password(me.id(), newHash);
        }
        passwordChanged[0] = newHash != null;
        SessionUser updated = new SessionUser(me.id(), name, email.isEmpty() ? null : email, users.roles(me.id()));
        log(updated, ip, newHash != null ? "PROFILE_PASSWORD" : "PROFILE_SAVE", "profile", me.id());
        return updated;
    }

    private void failIfBroken(String password, String confirm, boolean checkConfirm) {
        List<String> broken = config.brokenRules(password, confirm, checkConfirm);
        if (!broken.isEmpty()) {
            throw new ApiException(400, "BAD_PASSWORD", "The password breaks: " + String.join(", ", broken) + ".");
        }
    }

    private static String text(Object value) {
        return value == null ? "" : String.valueOf(value);
    }

    @Override
    public void reset() {
        ghosts.clear();
    }
}
