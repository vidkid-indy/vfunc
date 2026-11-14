// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.auth;

import jakarta.servlet.http.HttpSession;
import jakarta.servlet.http.HttpSessionEvent;
import jakarta.servlet.http.HttpSessionListener;
import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.concurrent.ConcurrentHashMap;
import org.springframework.stereotype.Component;
import vfunc.simplebackend.common.Resettable;

/**
 * Knows which sessions belong to which user, so that a changed password ends the other sessions of
 * that user (a stolen session does not survive the owner's password change).
 */
@Component
public class UserSessions implements HttpSessionListener, Resettable {

    private static final String USER = "simplebackend.user";

    private final Map<String, Set<HttpSession>> byUser = new ConcurrentHashMap<>();

    public void register(String userId, HttpSession session) {
        session.setAttribute(USER, userId);
        byUser.computeIfAbsent(userId, k -> ConcurrentHashMap.newKeySet()).add(session);
    }

    /** Ends every session of the user except the one that makes the change (or all of them, when it is null). */
    public void invalidateOthers(String userId, HttpSession keep) {
        Set<HttpSession> all = byUser.get(userId);
        if (all == null) {
            return;
        }
        for (HttpSession s : new ArrayList<>(all)) {
            if (keep != null && s == keep) {
                continue;
            }
            all.remove(s);
            try {
                s.invalidate();
            } catch (IllegalStateException alreadyGone) {
                // the session had ended already
            }
        }
    }

    public List<String> usersOnline() {
        return new ArrayList<>(byUser.keySet());
    }

    @Override
    public void sessionDestroyed(HttpSessionEvent event) {
        Object userId = event.getSession().getAttribute(USER);
        if (userId != null) {
            Set<HttpSession> all = byUser.get(userId.toString());
            if (all != null) {
                all.remove(event.getSession());
            }
        }
    }

    /** For the e2e profile: every session ends (the data under them was replaced). */
    @Override
    public void reset() {
        for (String userId : new ArrayList<>(byUser.keySet())) {
            invalidateOthers(userId, null);
        }
        byUser.clear();
    }
}
