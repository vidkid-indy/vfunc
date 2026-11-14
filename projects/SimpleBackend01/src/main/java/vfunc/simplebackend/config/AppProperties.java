// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.config;

import java.util.List;
import org.springframework.boot.context.properties.ConfigurationProperties;

/**
 * The settings of the application (prefix "simplebackend").
 *
 * @param secret         the key that protects the one-time codes; at least 32 characters. It has no default:
 *                       outside the demo profile the application does not start without it. Set it from the
 *                       environment (SIMPLEBACKEND_SECRET), never in a file of the repository.
 * @param staticRoot     the folder of the repository that holds layer1/ to layer3/ and projects/
 * @param allowedOrigins origins besides the host of the request that may send changes (behind a proxy)
 * @param csp            the Content-Security-Policy header of every answer
 * @param limits         request limits (per client address and per target)
 * @param mail           how mail leaves: "outbox" (a table and the log: demo and tests) or "smtp"
 */
@ConfigurationProperties(prefix = "simplebackend")
public record AppProperties(String secret, String staticRoot, List<String> allowedOrigins, String csp,
                            Limits limits, Mail mail) {

    /** @param authPerMinute calls of sign in, register, one-time code and reset per client address and minute
     *  @param otpPer10Minutes codes sent for one target in ten minutes */
    public record Limits(Integer authPerMinute, Integer otpPer10Minutes) {
        public Limits {
            if (authPerMinute == null) {
                authPerMinute = 30;
            }
            if (otpPer10Minutes == null) {
                otpPer10Minutes = 5;
            }
        }
    }

    /** @param mode "outbox" or "smtp"; @param from the sender address of the mail */
    public record Mail(String mode, String from) {
        public Mail {
            if (mode == null || mode.isBlank()) {
                mode = "smtp";
            }
            if (from == null || from.isBlank()) {
                from = "no-reply@localhost";
            }
        }
    }

    public AppProperties {
        if (staticRoot == null || staticRoot.isBlank()) {
            staticRoot = "../..";
        }
        if (allowedOrigins == null) {
            allowedOrigins = List.of();
        }
        if (csp == null || csp.isBlank()) {
            csp = "default-src 'self'; script-src 'self' 'wasm-unsafe-eval'; style-src 'self'; "
                    + "style-src-attr 'unsafe-inline'; img-src 'self' data:; connect-src 'self'; "
                    + "object-src 'none'; base-uri 'none'; form-action 'self'; frame-ancestors 'none'";
        }
        if (limits == null) {
            limits = new Limits(null, null);
        }
        if (mail == null) {
            mail = new Mail(null, null);
        }
    }
}
