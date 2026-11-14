// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.boot;

import jakarta.servlet.http.HttpServletRequest;
import java.net.InetAddress;
import java.net.UnknownHostException;
import java.util.List;
import java.util.Map;
import org.springframework.context.annotation.Profile;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.http.HttpStatus;
import vfunc.simplebackend.api.ApiException;
import vfunc.simplebackend.common.Resettable;
import vfunc.simplebackend.data.OtpMapper;

/**
 * Helpers for the browser tests, in the "e2e" profile only (which runs only together with the demo
 * profile, on 127.0.0.1): read the "sent mail box" (a test has no mail account to read the one-time code
 * from) and start from fresh data. The beans do not exist in any other profile.
 */
@RestController
@Profile("e2e")
public class E2eSupportController {

    private final OtpMapper otps;
    private final Bootstrap bootstrap;
    private final List<Resettable> resettables;

    public E2eSupportController(OtpMapper otps, Bootstrap bootstrap, List<Resettable> resettables) {
        this.otps = otps;
        this.bootstrap = bootstrap;
        this.resettables = resettables;
    }

    private static void loopbackOnly(HttpServletRequest request) {
        try {
            if (!InetAddress.getByName(request.getRemoteAddr()).isLoopbackAddress()) {
                throw new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Not found.");
            }
        } catch (UnknownHostException e) {
            throw new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", "Not found.");
        }
    }

    @GetMapping("/e2e/mailbox")
    public List<Map<String, Object>> mailbox(@RequestParam("to") String to, HttpServletRequest request) {
        loopbackOnly(request);
        return otps.outboxFor(to);
    }

    @PostMapping("/e2e/reset")
    public Map<String, Object> reset(HttpServletRequest request) {
        loopbackOnly(request);
        bootstrap.reseed();
        resettables.forEach(Resettable::reset);
        return Map.of("ok", true);
    }
}
