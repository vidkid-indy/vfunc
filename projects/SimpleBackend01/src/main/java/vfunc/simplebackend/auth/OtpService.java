// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.auth;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Map;
import org.springframework.stereotype.Service;
import vfunc.simplebackend.api.ApiException;
import vfunc.simplebackend.common.RateLimiter;
import vfunc.simplebackend.config.AppProperties;
import vfunc.simplebackend.data.OtpMapper;
import vfunc.simplebackend.data.OtpMapper.OtpRow;
import vfunc.simplebackend.data.UserMapper;
import vfunc.simplebackend.data.UserMapper.UserRow;
import vfunc.simplebackend.mail.Mailer;

/**
 * One-time codes for a user id: six digits, good for three minutes, five tries, sent to the e-mail of
 * the account; a right code gives a one-time ticket for the next step (reset the password, change it).
 * Only keyed hashes of the code and the ticket are stored. {@link #send} answers the same for an id that
 * does not exist, so it does not tell who has an account.
 */
@Service
public class OtpService {

    private static final Logger log = LoggerFactory.getLogger(OtpService.class);
    static final int LIFETIME_SECONDS = 180;
    private static final int MAX_TRIES = 5;

    private final OtpMapper otps;
    private final UserMapper users;
    private final Secrets secrets;
    private final Mailer mailer;
    private final RateLimiter limiter;
    private final AppProperties properties;

    public OtpService(OtpMapper otps, UserMapper users, Secrets secrets, Mailer mailer, RateLimiter limiter,
                      AppProperties properties) {
        this.otps = otps;
        this.users = users;
        this.secrets = secrets;
        this.mailer = mailer;
        this.limiter = limiter;
        this.properties = properties;
    }

    private static String clean(String target) {
        return target == null ? "" : target.trim();
    }

    public Map<String, Object> send(String targetIn, String ip) {
        String target = clean(targetIn);
        if (target.isEmpty() || target.length() > 64) {
            throw new ApiException(400, "TARGET_REQUIRED", "Say whose code this is.");
        }
        limiter.check("auth-ip:" + ip, properties.limits().authPerMinute(), Duration.ofMinutes(1));
        limiter.check("otp-target:" + target, properties.limits().otpPer10Minutes(), Duration.ofMinutes(10));
        LocalDateTime now = LocalDateTime.now();
        otps.purge(now);
        UserRow user = users.find(target);
        if (user != null && user.userId.equals(target) && user.email != null && !user.email.isBlank()) {
            String code = secrets.code();
            otps.clear(target);
            otps.insert(target, secrets.hmac("otp:" + target, code), now.plusSeconds(LIFETIME_SECONDS), now);
            try {
                mailer.send(user.email, "Your verification code / 인증 코드",
                        "Your code is " + code + ". It is valid for 3 minutes. If you did not ask for it, ignore this mail.\n"
                        + "인증 코드는 " + code + " 입니다. 3분 동안 유효합니다. 요청하지 않았다면 무시하세요.");
            } catch (RuntimeException failed) {
                // A mail server that is down must not show which ids exist: the answer stays the same, the failure is logged.
                log.error("The one-time code could not be mailed", failed);
            }
        }
        return Map.of("expiresIn", LIFETIME_SECONDS);
    }

    /** Right code within three minutes and five tries: the ticket (once). */
    public String verify(String targetIn, String codeIn, String ip) {
        String target = clean(targetIn);
        limiter.check("auth-ip:" + ip, properties.limits().authPerMinute(), Duration.ofMinutes(1));
        OtpRow row = target.isEmpty() ? null : otps.pending(target);
        LocalDateTime now = LocalDateTime.now();
        if (row == null || row.expiresAt.isBefore(now)) {
            throw new ApiException(410, "OTP_EXPIRED", "The code has expired: ask for a new one.");
        }
        if (row.tryCount >= MAX_TRIES) {
            otps.delete(row.otpId);
            throw new ApiException(429, "OTP_TOO_MANY", "Too many wrong codes: ask for a new one.");
        }
        otps.addTry(row.otpId);
        String code = codeIn == null ? "" : codeIn.trim();
        if (!secrets.same(row.codeHash, secrets.hmac("otp:" + target, code))) {
            throw new ApiException(400, "OTP_WRONG", "The code is wrong.");
        }
        String ticket = secrets.ticket();
        otps.markVerified(row.otpId, secrets.hmac("ticket:" + target, ticket), now.plusSeconds(LIFETIME_SECONDS));
        return ticket;
    }

    /** Uses a ticket up (it works once, for its own target, for three minutes). */
    public boolean takeTicket(String targetIn, String ticket) {
        String target = clean(targetIn);
        if (target.isEmpty() || ticket == null || ticket.isBlank() || ticket.length() > 100) {
            return false;
        }
        return otps.takeTicket(target, secrets.hmac("ticket:" + target, ticket), LocalDateTime.now()) == 1;
    }
}
