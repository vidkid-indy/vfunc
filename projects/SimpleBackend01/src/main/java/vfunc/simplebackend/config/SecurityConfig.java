// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.config;

import jakarta.servlet.http.HttpServletRequest;
import java.util.Optional;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.http.HttpMethod;
import org.springframework.http.HttpStatus;
import org.springframework.security.authentication.AnonymousAuthenticationToken;
import org.springframework.security.authorization.AuthorizationDecision;
import org.springframework.security.authorization.AuthorizationManager;
import org.springframework.security.config.Customizer;
import org.springframework.security.config.annotation.web.builders.HttpSecurity;
import org.springframework.security.config.annotation.web.configuration.EnableWebSecurity;
import org.springframework.security.config.http.SessionCreationPolicy;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.security.web.SecurityFilterChain;
import org.springframework.security.web.access.intercept.AuthorizationFilter;
import org.springframework.security.web.access.intercept.RequestAuthorizationContext;
import org.springframework.security.web.header.writers.ReferrerPolicyHeaderWriter;
import org.springframework.security.web.header.writers.StaticHeadersWriter;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.security.web.context.HttpSessionSecurityContextRepository;
import org.springframework.security.web.context.SecurityContextRepository;
import vfunc.simplebackend.api.ApiErrors;
import vfunc.simplebackend.api.ApiGuardFilter;
import vfunc.simplebackend.api.Calls;
import vfunc.simplebackend.api.Calls.Access;

/**
 * Default deny. A request is answered only if it is (a) a call of {@link Calls} that its access level
 * allows, or (b) a GET of an allowed file of the front end. Everything else is 404 and says nothing.
 * The access level is read from the call table, not from the controller, so a new endpoint cannot be
 * open by forgetting an annotation: a call that is not in the table does not exist.
 */
@Configuration
@EnableWebSecurity
public class SecurityConfig {

    public static final String ADMIN = "R_ADMIN";
    public static final String DEV = "R_DEV";

    /** The files of the front end that are served (see StaticFilesConfig). Nothing else of the repository. */
    public static final String[] PUBLIC_FILES = {
        "/", "/projects/SimpleFrontend01/", "/projects/SimpleFrontend01/index.html", "/projects/SimpleFrontend01/css/**",
        "/projects/SimpleFrontend01/js/**", "/projects/SimpleFrontend01/locales/**",
        "/projects/SimpleFrontend01/vendor/**",
        "/layer1/dist/**", "/layer1/css/**", "/layer2/dist/**", "/layer3/dist/**"
    };

    /** Nobody signs in through Spring's own user store (accounts are checked by AuthService): this one has no users. */
    @Bean
    public org.springframework.security.core.userdetails.UserDetailsService noUserStore() {
        return username -> {
            throw new org.springframework.security.core.userdetails.UsernameNotFoundException("no such user");
        };
    }

    @Bean
    public PasswordEncoder passwordEncoder() {
        return new BCryptPasswordEncoder(12);
    }

    /** The security context lives in the HTTP session only (never in a request header or a parameter). */
    @Bean
    public SecurityContextRepository securityContextRepository() {
        return new HttpSessionSecurityContextRepository();
    }

    @Bean
    public ApiGuardFilter apiGuardFilter(AppProperties properties) {
        return new ApiGuardFilter(properties);
    }

    @Bean
    public SecurityFilterChain filterChain(HttpSecurity http, ApiGuardFilter guard, AppProperties properties,
                                           SecurityContextRepository contextRepository, Environment environment)
            throws Exception {
        http
            .csrf(csrf -> csrf.disable()) // replaced by ApiGuardFilter (header + JSON + origin), see there
            .formLogin(form -> form.disable())
            .httpBasic(basic -> basic.disable())
            .logout(logout -> logout.disable())
            .requestCache(cache -> cache.disable())
            .securityContext(context -> context.securityContextRepository(contextRepository))
            .sessionManagement(session -> session
                .sessionCreationPolicy(SessionCreationPolicy.IF_REQUIRED)
                .sessionFixation(fixation -> fixation.changeSessionId()))
            .headers(headers -> headers
                .contentSecurityPolicy(csp -> csp.policyDirectives(properties.csp()))
                .frameOptions(frame -> frame.deny())
                .referrerPolicy(ref -> ref.policy(ReferrerPolicyHeaderWriter.ReferrerPolicy.NO_REFERRER))
                .httpStrictTransportSecurity(Customizer.withDefaults())
                .addHeaderWriter(new StaticHeadersWriter("Permissions-Policy", "camera=(), microphone=(), geolocation=()")))
            .exceptionHandling(ex -> ex
                .authenticationEntryPoint((request, response, e) -> {
                    if (isApi(request)) {
                        ApiErrors.write(response, HttpStatus.UNAUTHORIZED, "UNAUTHENTICATED", "Sign in first.");
                    } else {
                        ApiErrors.write(response, HttpStatus.NOT_FOUND, "NOT_FOUND", "Not found.");
                    }
                })
                .accessDeniedHandler((request, response, e) -> {
                    if (isApi(request)) {
                        ApiErrors.write(response, HttpStatus.FORBIDDEN, "FORBIDDEN", "You may not do this.");
                    } else {
                        ApiErrors.write(response, HttpStatus.NOT_FOUND, "NOT_FOUND", "Not found.");
                    }
                }))
            .authorizeHttpRequests(auth -> {
                auth.requestMatchers("/api/**").access(callAccess());
                auth.requestMatchers(HttpMethod.GET, PUBLIC_FILES).permitAll();
                if (environment.acceptsProfiles(Profiles.of("e2e"))) {
                    // Test helpers (read the mail box, reset the data) exist in the e2e profile only,
                    // and answer to this computer only (the controller checks the address).
                    auth.requestMatchers("/e2e/**").permitAll();
                }
                auth.anyRequest().denyAll();
            })
            .addFilterBefore(guard, AuthorizationFilter.class);
        return http.build();
    }

    private static boolean isApi(HttpServletRequest request) {
        String path = request.getRequestURI();
        return path.equals("/api") || path.startsWith("/api/");
    }

    /** The access level of the call in the table decides. A request that is no call is refused. */
    static AuthorizationManager<RequestAuthorizationContext> callAccess() {
        return (authentication, context) -> {
            HttpServletRequest request = context.getRequest();
            Optional<Calls.Call> call = Calls.find(request.getMethod(), request.getRequestURI());
            if (call.isEmpty()) {
                return new AuthorizationDecision(false);
            }
            Authentication auth = authentication.get();
            boolean signedIn = auth != null && auth.isAuthenticated() && !(auth instanceof AnonymousAuthenticationToken);
            Set<String> roles = signedIn
                    ? auth.getAuthorities().stream().map(GrantedAuthority::getAuthority).collect(Collectors.toSet())
                    : Set.of();
            Access access = call.get().access();
            boolean allowed = switch (access) {
                case PUBLIC -> true;
                case USER -> signedIn;
                case ADMIN_OR_DEV -> roles.contains(ADMIN) || roles.contains(DEV);
                case ADMIN -> roles.contains(ADMIN);
            };
            return new AuthorizationDecision(allowed);
        };
    }
}
