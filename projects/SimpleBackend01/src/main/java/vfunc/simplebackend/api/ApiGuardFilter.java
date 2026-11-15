// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.api;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.io.IOException;
import java.net.URI;
import java.util.Set;
import org.springframework.http.HttpStatus;
import org.springframework.web.filter.OncePerRequestFilter;
import vfunc.simplebackend.config.AppProperties;

/**
 * The first gate of /api, before any authorization or controller:
 * <ol>
 *   <li>a method and path that are not a call of {@link Calls} get 404 (no 405: the answer does not
 *       tell which paths exist);</li>
 *   <li>a body over 8 MB is refused (413) before anything reads it;</li>
 *   <li>a change (anything but GET) must look like it comes from our page: the header
 *       "X-Requested-With: vfunc" (a cross-site form or image cannot add it), a JSON body, an Origin that
 *       is this host, and no "cross-site" Sec-Fetch-Site. This is the CSRF defence of the cookie session.</li>
 * </ol>
 */
public class ApiGuardFilter extends OncePerRequestFilter {

    public static final String HEADER = "X-Requested-With";
    public static final String HEADER_VALUE = "vfunc";
    private static final Set<String> SAFE = Set.of("GET", "HEAD", "OPTIONS");
    /** The biggest body of a call (a post of 2,000,000 letters with pictures fits): bigger is refused before it is read. */
    static final long MAX_BODY = 8L * 1024 * 1024;

    private final AppProperties properties;

    public ApiGuardFilter(AppProperties properties) {
        this.properties = properties;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = request.getRequestURI();
        return !(path.equals("/api") || path.startsWith("/api/"));
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response, FilterChain chain)
            throws ServletException, IOException {
        String method = request.getMethod();
        if (Calls.find(method, request.getRequestURI()).isEmpty()) {
            ApiErrors.write(response, HttpStatus.NOT_FOUND, "NOT_FOUND", "Not found.");
            return;
        }
        if (request.getContentLengthLong() > MAX_BODY) {
            ApiErrors.write(response, HttpStatus.CONTENT_TOO_LARGE, "TOO_LONG", "The request is too big.");
            return;
        }
        // A chunked body has no length to check up front; our page always sends one, so a change without it is refused.
        if (!SAFE.contains(method) && request.getContentLengthLong() < 0) {
            ApiErrors.write(response, HttpStatus.LENGTH_REQUIRED, "LENGTH_REQUIRED", "The request needs a length.");
            return;
        }
        if (!SAFE.contains(method) && !looksSameSite(request)) {
            ApiErrors.write(response, HttpStatus.FORBIDDEN, "FORBIDDEN_ORIGIN", "The request was refused.");
            return;
        }
        chain.doFilter(request, response);
    }

    private boolean looksSameSite(HttpServletRequest request) {
        if (!HEADER_VALUE.equals(request.getHeader(HEADER))) {
            return false;
        }
        if (request.getContentLengthLong() != 0) { // a body (or a chunked one) has to be JSON
            String type = request.getContentType();
            if (type == null || !type.toLowerCase().startsWith("application/json")) {
                return false;
            }
        }
        String site = request.getHeader("Sec-Fetch-Site");
        if (site != null && !site.equals("same-origin") && !site.equals("none")) {
            return false;
        }
        String origin = request.getHeader("Origin");
        if (origin == null) {
            return true;
        }
        if (properties.allowedOrigins().contains(origin)) {
            return true;
        }
        try {
            URI uri = URI.create(origin);
            String host = request.getHeader("Host");
            if (host == null || uri.getHost() == null || uri.getScheme() == null) {
                return false;
            }
            String originHost = uri.getPort() < 0 ? uri.getHost() : uri.getHost() + ":" + uri.getPort();
            return originHost.equalsIgnoreCase(host) && uri.getScheme().equalsIgnoreCase(request.getScheme());
        } catch (IllegalArgumentException e) {
            return false;
        }
    }
}
