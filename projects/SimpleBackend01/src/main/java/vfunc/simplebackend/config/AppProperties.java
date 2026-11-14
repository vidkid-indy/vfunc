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
 */
@ConfigurationProperties(prefix = "simplebackend")
public record AppProperties(String secret, String staticRoot, List<String> allowedOrigins, String csp) {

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
    }
}
