// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.content;

import jakarta.servlet.http.HttpServletRequest;
import java.time.LocalDate;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.stream.Collectors;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vfunc.simplebackend.api.ApiException;
import vfunc.simplebackend.auth.AuthService;
import vfunc.simplebackend.auth.SessionSupport;
import vfunc.simplebackend.auth.SessionUser;
import vfunc.simplebackend.common.Dates;
import vfunc.simplebackend.data.ContentMapper;

/**
 * What the pages read: the public settings, dictionary, system messages, licenses and latest posts (no
 * sign-in) and the menus, settings, popups and the page-view log of the signed-in user.
 */
@RestController
public class ContentController {

    private static final Set<String> PUBLIC_KINDS = Set.of("NOTICE", "FAQ");
    private static final Set<String> MEMBER_KINDS = Set.of("FREE");

    private final ContentMapper content;
    private final ConfigService config;
    private final SessionSupport session;
    private final AuthService auth;

    public ContentController(ContentMapper content, ConfigService config, SessionSupport session, AuthService auth) {
        this.content = content;
        this.config = config;
        this.session = session;
        this.auth = auth;
    }

    // --- public ---------------------------------------------------------------------------------

    /** The settings a signed-out page may know: the password rules and whether a new account waits. */
    @GetMapping("/api/config/public")
    public Map<String, Object> configPublic() {
        Map<String, String> all = config.all();
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("passwordPolicy", config.passwordPolicy(all));
        out.put("autoApprove", "true".equals(all.get("AUTO_APPROVE_USER")));
        out.put("termsKey", all.getOrDefault("TERMS_MSG_KEY", "MSG_TERMS"));
        out.put("privacyKey", all.getOrDefault("PRIVACY_MSG_KEY", "MSG_PRIVACY"));
        out.put("privacyOfficerEmail", all.getOrDefault("PRIVACY_OFFICER_EMAIL", ""));
        return out;
    }

    @GetMapping("/api/dictionary")
    public Map<String, Object> dictionary(@RequestParam(name = "lang", required = false) String lang) {
        Map<String, Object> out = new LinkedHashMap<>();
        for (Map<String, Object> row : content.dictionary(shortText(lang, "en", 10))) {
            out.put(String.valueOf(row.get("dict_key")), row.get("dict_value"));
        }
        return out;
    }

    /** The newest version of a system message in a language (terms, privacy policy), or English. */
    @GetMapping("/api/sysmessages/active")
    public Map<String, Object> activeMessage(@RequestParam(name = "key", required = false) String key,
                                             @RequestParam(name = "lang", required = false) String lang) {
        Map<String, Object> row = content.activeMessage(shortText(key, "", 100), shortText(lang, "en", 10));
        if (row == null) {
            row = content.activeMessage(shortText(key, "", 100), "en");
        }
        if (row != null) {
            Dates.plain(List.of(row));
        }
        return row;
    }

    @GetMapping("/api/licenses/public")
    public List<Map<String, Object>> publicLicenses() {
        return content.publicLicenses();
    }

    /**
     * The newest posts of a kind: notices and FAQ are public (the login page shows them); the free board needs a
     * sign-in (its titles and writers are for the members); the questions are for nobody here.
     */
    @GetMapping("/api/boards/latest")
    public List<Map<String, Object>> latest(@RequestParam(name = "type", required = false) String type,
                                            @RequestParam(name = "limit", required = false) String limit) {
        String kind = shortText(type, "", 20);
        if (!PUBLIC_KINDS.contains(kind) && !MEMBER_KINDS.contains(kind)) {
            return List.of();
        }
        if (MEMBER_KINDS.contains(kind)) {
            session.require();
        }
        int n = 5;
        try {
            n = Math.max(1, Math.min(20, Integer.parseInt(limit == null ? "5" : limit.trim())));
        } catch (NumberFormatException e) {
            // keep 5
        }
        return Dates.plain(content.latest(kind, n));
    }

    // --- signed in ------------------------------------------------------------------------------

    /** The menu tree the roles of the user may open: a group shows when one of its screens does. */
    @GetMapping("/api/menus/mine")
    public List<Map<String, Object>> menusMine() {
        SessionUser me = session.require();
        Set<String> granted = me.roles().isEmpty() ? Set.of() : Set.copyOf(content.grantedMenus(me.roles()));
        List<Map<String, Object>> rows = content.activeMenus();
        Map<String, Map<String, Object>> byId = new LinkedHashMap<>();
        for (Map<String, Object> m : rows) {
            Map<String, Object> node = new LinkedHashMap<>();
            node.put("id", m.get("menu_id"));
            node.put("name", m.get("menu_name"));
            node.put("program", m.get("program_id"));
            node.put("children", new ArrayList<Map<String, Object>>());
            byId.put(String.valueOf(m.get("menu_id")), node);
        }
        List<Map<String, Object>> roots = new ArrayList<>();
        for (Map<String, Object> m : rows) {
            String id = String.valueOf(m.get("menu_id"));
            if (!granted.contains(id)) {
                continue;
            }
            Object parent = m.get("parent_id");
            if (parent != null && byId.containsKey(String.valueOf(parent))) {
                children(byId.get(String.valueOf(parent))).add(byId.get(id));
            } else if (parent == null) {
                roots.add(byId.get(id));
            }
        }
        return roots.stream().filter(r -> r.get("program") != null || !children(r).isEmpty()).collect(Collectors.toList());
    }

    @SuppressWarnings("unchecked")
    private static List<Map<String, Object>> children(Map<String, Object> node) {
        return (List<Map<String, Object>>) node.get("children");
    }

    @GetMapping("/api/config")
    public List<Map<String, Object>> configAll() {
        session.requireRole("R_ADMIN");
        return content.configAll();
    }

    /** The notices to show in a popup today to this user (their date window and target). */
    @GetMapping("/api/boards/popups")
    public List<Map<String, Object>> popups() {
        SessionUser me = session.require();
        List<Map<String, Object>> out = new ArrayList<>();
        for (Map<String, Object> r : content.popups(LocalDate.now())) {
            String target = String.valueOf(r.get("popup_target"));
            if (target.equals("ALL") || me.roles().contains(target)) {
                Map<String, Object> item = new LinkedHashMap<>();
                item.put("board_id", r.get("board_id"));
                item.put("title", r.get("title"));
                item.put("content", r.get("content"));
                out.add(item);
            }
        }
        return out;
    }

    /** The shell says which menu a user opened. Only a menu that exists is written. */
    @PostMapping("/api/logs/visit")
    public Map<String, Object> visit(@RequestBody(required = false) Map<String, Object> request, HttpServletRequest http) {
        SessionUser me = session.require();
        String id = request != null && request.get("menuId") instanceof String s ? s.trim() : "";
        if (id.isEmpty() || id.length() > 50 || content.menuExists(id) == 0) {
            throw new ApiException(404, "NOT_FOUND", "There is no such menu.");
        }
        auth.log(me, SessionSupport.ip(http), "PAGE_VIEW", id, "Opened " + id);
        return Map.of("menuId", id);
    }

    private static String shortText(String value, String fallback, int max) {
        if (value == null || value.isBlank()) {
            return fallback;
        }
        String v = value.trim();
        return v.length() > max ? v.substring(0, max) : v;
    }
}
