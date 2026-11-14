// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import vfunc.simplebackend.api.ApiException;

/** auth.login, auth.logout, auth.me, auth.register, auth.resetPassword, otp.send, otp.verify, me.save. */
@RestController
public class AuthController {

    private final AuthService auth;
    private final OtpService otp;
    private final SessionSupport session;
    private final UserSessions userSessions;

    public AuthController(AuthService auth, OtpService otp, SessionSupport session, UserSessions userSessions) {
        this.auth = auth;
        this.otp = otp;
        this.session = session;
        this.userSessions = userSessions;
    }

    private static Map<String, Object> body(Map<String, Object> body) {
        return body == null ? Map.of() : body;
    }

    private static String str(Map<String, Object> body, String key) {
        Object value = body.get(key);
        return value instanceof String s ? s : null;
    }

    @PostMapping("/api/auth/login")
    public Map<String, Object> login(@RequestBody(required = false) Map<String, Object> request,
                                     HttpServletRequest http, HttpServletResponse response) {
        Map<String, Object> p = body(request);
        SessionUser user = auth.login(str(p, "userId"), str(p, "password"), SessionSupport.ip(http));
        session.start(http, response, user);
        return user.toJson();
    }

    @PostMapping("/api/auth/logout")
    public ResponseEntity<Void> logout(HttpServletRequest http) {
        try {
            SessionUser me = session.require();
            auth.log(me, SessionSupport.ip(http), "LOGOUT", null, "Signed out");
        } catch (ApiException notSignedIn) {
            // logging out when nobody is signed in is fine: it does nothing
        }
        session.end(http);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/auth/me")
    public Map<String, Object> me() {
        SessionUser now = auth.current(session.require());
        if (now == null) {
            throw new ApiException(401, "UNAUTHENTICATED", "Sign in first.");
        }
        return now.toJson();
    }

    @PostMapping("/api/auth/register")
    public Map<String, Object> register(@RequestBody(required = false) Map<String, Object> request, HttpServletRequest http) {
        return auth.register(body(request), SessionSupport.ip(http));
    }

    @PostMapping("/api/auth/reset-password")
    public Map<String, Object> resetPassword(@RequestBody(required = false) Map<String, Object> request, HttpServletRequest http) {
        auth.resetPassword(body(request), SessionSupport.ip(http));
        return Map.of("ok", true);
    }

    @PostMapping("/api/otp/send")
    public Map<String, Object> otpSend(@RequestBody(required = false) Map<String, Object> request, HttpServletRequest http) {
        return otp.send(str(body(request), "target"), SessionSupport.ip(http));
    }

    @PostMapping("/api/otp/verify")
    public Map<String, Object> otpVerify(@RequestBody(required = false) Map<String, Object> request, HttpServletRequest http) {
        Map<String, Object> p = body(request);
        return Map.of("ticket", otp.verify(str(p, "target"), str(p, "code"), SessionSupport.ip(http)));
    }

    @PostMapping("/api/me/save")
    public Map<String, Object> meSave(@RequestBody(required = false) Map<String, Object> request,
                                      HttpServletRequest http, HttpServletResponse response) {
        SessionUser me = session.require();
        boolean[] passwordChanged = new boolean[1];
        SessionUser updated = auth.saveMe(me, body(request), SessionSupport.ip(http), passwordChanged);
        session.replace(http, response, updated);
        if (passwordChanged[0]) {
            userSessions.invalidateOthers(me.id(), http.getSession(false));
        }
        return updated.toJson();
    }
}
