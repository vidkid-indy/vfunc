// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.auth;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import jakarta.servlet.http.HttpSession;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.context.SecurityContext;
import org.springframework.security.core.context.SecurityContextHolder;
import org.springframework.security.web.context.SecurityContextRepository;
import org.springframework.stereotype.Component;
import vfunc.simplebackend.api.ApiException;

/** Starts, replaces and ends the session of the signed-in user, and tells who is asking. */
@Component
public class SessionSupport {

    private final SecurityContextRepository repository;
    private final UserSessions userSessions;

    public SessionSupport(SecurityContextRepository repository, UserSessions userSessions) {
        this.repository = repository;
        this.userSessions = userSessions;
    }

    /** A new session id for the sign-in (a session id given before it is never kept: no session fixation). */
    public void start(HttpServletRequest request, HttpServletResponse response, SessionUser user) {
        if (request.getSession(false) != null) {
            request.changeSessionId();
        }
        HttpSession session = request.getSession(true);
        bind(request, response, user);
        userSessions.register(user.id(), session);
    }

    /** Puts a changed user (a new name, for example) into the session that makes the call. */
    public void replace(HttpServletRequest request, HttpServletResponse response, SessionUser user) {
        bind(request, response, user);
    }

    private void bind(HttpServletRequest request, HttpServletResponse response, SessionUser user) {
        var authorities = user.roles().stream().map(SimpleGrantedAuthority::new).toList();
        Authentication authentication = UsernamePasswordAuthenticationToken.authenticated(user, null, authorities);
        SecurityContext context = SecurityContextHolder.createEmptyContext();
        context.setAuthentication(authentication);
        SecurityContextHolder.setContext(context);
        repository.saveContext(context, request, response);
    }

    public void end(HttpServletRequest request) {
        HttpSession session = request.getSession(false);
        SecurityContextHolder.clearContext();
        if (session != null) {
            session.invalidate();
        }
    }

    /** The signed-in user, or a 401. */
    public SessionUser require() {
        Authentication auth = SecurityContextHolder.getContext().getAuthentication();
        if (auth != null && auth.getPrincipal() instanceof SessionUser user) {
            return user;
        }
        throw new ApiException(401, "UNAUTHENTICATED", "Sign in first.");
    }

    /** The signed-in user if one of the roles is theirs, or a 403 (a second check behind the gate of Calls.java). */
    public SessionUser requireRole(String... roles) {
        SessionUser user = require();
        for (String role : roles) {
            if (user.roles().contains(role)) {
                return user;
            }
        }
        throw new ApiException(403, "FORBIDDEN", "You may not do this.");
    }

    public static String ip(HttpServletRequest request) {
        return request.getRemoteAddr();
    }
}
