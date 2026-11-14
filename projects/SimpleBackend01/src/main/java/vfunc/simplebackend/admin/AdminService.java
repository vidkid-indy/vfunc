// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.admin;

import static vfunc.simplebackend.common.Input.atMost;
import static vfunc.simplebackend.common.Input.flagOn;
import static vfunc.simplebackend.common.Input.integer;
import static vfunc.simplebackend.common.Input.list;
import static vfunc.simplebackend.common.Input.orNull;
import static vfunc.simplebackend.common.Input.required;
import static vfunc.simplebackend.common.Input.text;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.HashMap;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Set;
import java.util.regex.Pattern;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vfunc.simplebackend.api.ApiException;
import vfunc.simplebackend.auth.AuthService;
import vfunc.simplebackend.auth.SessionUser;
import vfunc.simplebackend.auth.UserSessions;
import vfunc.simplebackend.common.Dates;
import vfunc.simplebackend.content.ConfigService;
import vfunc.simplebackend.data.UserMapper;

/**
 * The administration (codes, roles, what a role may open, users, menus). Every method here is for the
 * administrator: the gate (Calls.java) refuses everybody else before it runs, and nothing here trusts
 * the screen. Rules the mock server did not have: the last active administrator cannot be removed,
 * locked, demoted or deleted; a user whose status, roles or existence changes loses their sessions;
 * texts are cut to what the columns hold (an over-long text is a 400, not a 500).
 */
@Service
@Transactional
public class AdminService {

    private static final String ADMIN = "R_ADMIN";
    private static final List<String> BUILT_IN_ROLES = List.of("R_ADMIN", "R_USER", "R_DEV");
    private static final List<String> STATUSES = List.of("ACTIVE", "PENDING", "DORMANT", "WITHDRAWN");
    private static final Pattern GROUP_ID = Pattern.compile("^[A-Z][A-Z0-9_]{1,30}$");
    private static final Pattern CODE_ID = Pattern.compile("^[A-Z0-9_]{1,30}$");
    private static final Pattern ROLE_ID = Pattern.compile("^R_[A-Z0-9_]{1,28}$");
    private static final Pattern MENU_ID = Pattern.compile("^[a-z][a-z0-9_]{1,30}$");
    private static final Pattern USER_ID = Pattern.compile("^[A-Za-z0-9]{4,16}$");
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");

    private final AdminMapper db;
    private final UserMapper users;
    private final AuthService auth;
    private final ConfigService config;
    private final PasswordEncoder encoder;
    private final UserSessions sessions;

    public AdminService(AdminMapper db, UserMapper users, AuthService auth, ConfigService config,
                        PasswordEncoder encoder, UserSessions sessions) {
        this.db = db;
        this.users = users;
        this.auth = auth;
        this.config = config;
        this.encoder = encoder;
        this.sessions = sessions;
    }

    private void log(SessionUser admin, String ip, String action, String menu, String detail) {
        auth.log(admin, ip, action, menu, atMost(detail, "log", 900));
    }

    private static Map<String, Object> one(String key, Object value) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put(key, value);
        return out;
    }

    // --- common codes ----------------------------------------------------------------------------

    public List<Map<String, Object>> groups(String q) {
        return db.groups(atMost(text(q), "The search", 100));
    }

    public List<Map<String, Object>> codes(String groupId) {
        String id = text(groupId);
        return db.codes(id.isEmpty() ? null : atMost(id, "The group id", 50));
    }

    public Map<String, Object> saveGroup(Map<String, Object> p, SessionUser admin, String ip) {
        String id = required(p.get("groupId"), "The group id", 50);
        if (!GROUP_ID.matcher(id).matches()) {
            throw new ApiException(400, "BAD_ID", "The group id is capital letters, numbers and _.");
        }
        String name = required(p.get("name"), "The name", 100);
        String description = atMost(text(p.get("description")), "The description", 500);
        Integer deleted = db.groupDeleted(id);
        if (Boolean.TRUE.equals(p.get("isNew"))) {
            if (deleted != null && deleted == 0) {
                throw new ApiException(409, "DUPLICATE", "That group id is taken.");
            }
            if (deleted != null) {
                db.updateGroup(id, name, description);
            } else {
                db.insertGroup(id, name, description);
            }
        } else {
            if (deleted == null) {
                throw new ApiException(404, "NOT_FOUND", "There is no such group.");
            }
            db.updateGroup(id, name, description);
        }
        log(admin, ip, "CODE_GROUP_SAVE", "code", id);
        return one("groupId", id);
    }

    public void deleteGroup(Map<String, Object> p, SessionUser admin, String ip) {
        String id = text(p.get("groupId"));
        db.deleteCodesOfGroup(id);
        if (db.deleteGroup(id) == 0) {
            throw new ApiException(404, "NOT_FOUND", "There is no such group.");
        }
        log(admin, ip, "CODE_GROUP_DELETE", "code", id);
    }

    public Map<String, Object> saveCode(Map<String, Object> p, SessionUser admin, String ip) {
        String group = required(p.get("groupId"), "The group id", 50);
        String id = required(p.get("codeId"), "The code", 30);
        if (!CODE_ID.matcher(id).matches()) {
            throw new ApiException(400, "BAD_ID", "The code is capital letters, numbers and _.");
        }
        Integer groupDeleted = db.groupDeleted(group);
        if (groupDeleted == null || groupDeleted != 0) {
            throw new ApiException(404, "NOT_FOUND", "There is no such group.");
        }
        String name = required(p.get("name"), "The name", 100);
        int order = integer(p.get("sortOrder"), 1);
        int active = flagOn(p.get("active")) ? 1 : 0;
        Integer deleted = db.codeDeleted(group, id);
        if (Boolean.TRUE.equals(p.get("isNew"))) {
            if (deleted != null && deleted == 0) {
                throw new ApiException(409, "DUPLICATE", "That code exists in the group.");
            }
            if (deleted != null) {
                db.updateCode(group, id, name, order, active);
            } else {
                db.insertCode(group, id, name, order, active);
            }
        } else {
            if (deleted == null) {
                throw new ApiException(404, "NOT_FOUND", "There is no such code.");
            }
            db.updateCode(group, id, name, order, active);
        }
        log(admin, ip, "CODE_SAVE", "code", group + "/" + id);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("groupId", group);
        out.put("codeId", id);
        return out;
    }

    public void deleteCode(Map<String, Object> p, SessionUser admin, String ip) {
        String group = text(p.get("groupId"));
        String code = text(p.get("codeId"));
        if (db.deleteCode(group, code) == 0) {
            throw new ApiException(404, "NOT_FOUND", "There is no such code.");
        }
        log(admin, ip, "CODE_DELETE", "code", group + "/" + code);
    }

    // --- roles and what a role may open ----------------------------------------------------------

    public List<Map<String, Object>> roles() {
        return db.roles();
    }

    public Map<String, Object> saveRole(Map<String, Object> p, SessionUser admin, String ip) {
        String id = required(p.get("roleId"), "The role id", 30);
        if (!ROLE_ID.matcher(id).matches()) {
            throw new ApiException(400, "BAD_ID", "The role id starts with R_ and has capital letters, numbers and _.");
        }
        String name = required(p.get("name"), "The name", 100);
        String description = atMost(text(p.get("description")), "The description", 500);
        boolean exists = db.roleExists(id) > 0;
        boolean isNew = Boolean.TRUE.equals(p.get("isNew"));
        if (isNew && exists) {
            throw new ApiException(409, "DUPLICATE", "That role id is taken.");
        }
        if (!isNew && !exists) {
            throw new ApiException(404, "NOT_FOUND", "There is no such role.");
        }
        boolean withMenus = p.get("menuIds") instanceof List<?>;
        if (id.equals(ADMIN) && withMenus) {
            throw new ApiException(409, "PROTECTED", "The administrator role keeps every menu.");
        }
        if (isNew) {
            db.insertRole(id, name, description);
        } else {
            db.updateRole(id, name, description);
        }
        if (withMenus) {
            setMenus(id, list(p.get("menuIds")));
        }
        log(admin, ip, "ROLE_SAVE", "role", id);
        return one("roleId", id);
    }

    public void deleteRoles(Map<String, Object> p, SessionUser admin, String ip) {
        List<String> ids = list(p.get("roleIds"));
        for (String id : ids) {
            if (BUILT_IN_ROLES.contains(id)) {
                throw new ApiException(409, "PROTECTED", id + " is built in.");
            }
            if (db.roleUsers(id) > 0) {
                throw new ApiException(409, "IN_USE", id + " still has users.");
            }
        }
        for (String id : ids) {
            db.deleteRoleMenus(id);
            db.deleteRole(id);
        }
        log(admin, ip, "ROLE_DELETE", "role", String.join(",", ids));
    }

    public List<String> roleMenus(String roleId) {
        return db.roleMenus(text(roleId));
    }

    public void saveRoleMenus(Map<String, Object> p, SessionUser admin, String ip) {
        String id = text(p.get("roleId"));
        if (id.equals(ADMIN)) {
            throw new ApiException(409, "PROTECTED", "The administrator role keeps every menu.");
        }
        if (db.roleExists(id) == 0) {
            throw new ApiException(404, "NOT_FOUND", "There is no such role.");
        }
        setMenus(id, list(p.get("menuIds")));
        log(admin, ip, "ROLE_MENUS_SAVE", "rolemenu", id);
    }

    /** Replaces the menus a role may open: the menus and, for a screen, the folders above it. */
    private void setMenus(String roleId, List<String> menuIds) {
        Map<String, String> parents = new HashMap<>();
        for (Map<String, Object> m : db.menuParents()) {
            parents.put(String.valueOf(m.get("menu_id")), m.get("parent_id") == null ? null : String.valueOf(m.get("parent_id")));
        }
        Set<String> all = new LinkedHashSet<>();
        for (String id : menuIds) {
            if (!parents.containsKey(id)) {
                throw new ApiException(404, "NOT_FOUND", "There is no menu \"" + atMost(id, "The menu id", 50) + "\".");
            }
            for (String at = id; at != null && !all.contains(at); at = parents.get(at)) {
                all.add(at);
            }
        }
        db.deleteRoleMenus(roleId);
        for (String id : all) {
            db.grantMenu(roleId, id);
        }
    }

    // --- users -----------------------------------------------------------------------------------

    public List<Map<String, Object>> searchUsers(Map<String, String> q) {
        String status = text(q.get("status"));
        List<Map<String, Object>> rows = db.users(
                orNull(atMost(text(q.get("userId")), "The user id", 50)),
                orNull(atMost(text(q.get("name")), "The name", 100)),
                orNull(atMost(status, "The status", 20)),
                orNull(atMost(text(q.get("role")), "The role", 30)));
        Map<String, List<String>> roles = new HashMap<>();
        for (Map<String, Object> r : db.allUserRoles()) {
            roles.computeIfAbsent(String.valueOf(r.get("user_id")), k -> new ArrayList<>()).add(String.valueOf(r.get("role_id")));
        }
        for (Map<String, Object> row : rows) {
            row.put("roles", roles.getOrDefault(String.valueOf(row.get("user_id")), List.of()));
        }
        return Dates.plain(rows);
    }

    /** A new account (with a password the rules accept) or the data of an existing one; the roles are replaced. */
    public Map<String, Object> saveUser(Map<String, Object> p, SessionUser admin, String ip) {
        String id = required(p.get("userId"), "The user id", 50);
        String name = required(p.get("name"), "The name", 50);
        String email = atMost(text(p.get("email")), "The e-mail", 200);
        if (!email.isEmpty() && !EMAIL.matcher(email).matches()) {
            throw new ApiException(400, "BAD_VALUE", "The e-mail is not right.");
        }
        List<String> roles = list(p.get("roleIds"));
        if (roles.isEmpty()) {
            throw new ApiException(400, "REQUIRED", "A user needs at least one role.");
        }
        if (db.knownRoles(roles).size() != new LinkedHashSet<>(roles).size()) {
            throw new ApiException(404, "NOT_FOUND", "There is no such role.");
        }
        String status = text(p.get("status")).isEmpty() ? "ACTIVE" : text(p.get("status"));
        if (!STATUSES.contains(status)) {
            throw new ApiException(400, "BAD_STATUS", "Unknown status.");
        }
        UserMapper.UserRow existing = users.find(id);
        boolean found = existing != null;
        if (Boolean.TRUE.equals(p.get("isNew"))) {
            if (!USER_ID.matcher(id).matches()) {
                throw new ApiException(400, "BAD_USER_ID", "The user id is 4 to 16 letters and numbers.");
            }
            if (found) {
                throw new ApiException(409, "DUPLICATE", "That user id is taken.");
            }
            String password = text(p.get("password"));
            List<String> broken = config.brokenRules(password, null, false);
            if (!broken.isEmpty()) {
                throw new ApiException(400, "BAD_PASSWORD", "The password breaks: " + String.join(", ", broken) + ".");
            }
            users.insert(id, encoder.encode(password), name, status, orNull(email), LocalDateTime.now());
            new LinkedHashSet<>(roles).forEach(r -> users.addRole(id, r));
            users.addAgreement(id, "TERMS", "Y", "1.0", LocalDateTime.now());
            users.addAgreement(id, "PRIVACY", "Y", "1.0", LocalDateTime.now());
        } else {
            if (!found || !existing.userId.equals(id)) {
                throw new ApiException(404, "NOT_FOUND", "There is no such user.");
            }
            if (id.equals(admin.id()) && (!status.equals("ACTIVE") || !roles.contains(ADMIN))) {
                throw new ApiException(409, "SELF", "You cannot lock yourself out.");
            }
            if ((!status.equals("ACTIVE") || !roles.contains(ADMIN)) && db.otherActiveAdmins(List.of(id)) == 0) {
                throw new ApiException(409, "LAST_ADMIN", "There must stay one active administrator.");
            }
            db.updateUser(id, name, status, orNull(email));
            db.deleteUserRoles(id);
            new LinkedHashSet<>(roles).forEach(r -> users.addRole(id, r));
            if (!id.equals(admin.id())) {
                sessions.invalidateOthers(id, null); // their roles or state changed: they sign in again
            }
        }
        log(admin, ip, "USER_SAVE", "user", id);
        privacy(admin, List.of(id), Boolean.TRUE.equals(p.get("isNew")) ? "CREATE" : "UPDATE", null);
        return one("userId", id);
    }

    public Map<String, Object> deleteUsers(Map<String, Object> p, SessionUser admin, String ip) {
        List<String> ids = list(p.get("userIds"));
        if (ids.contains(admin.id())) {
            throw new ApiException(409, "SELF", "You cannot delete yourself.");
        }
        if (!ids.isEmpty() && db.otherActiveAdmins(ids) == 0) {
            throw new ApiException(409, "LAST_ADMIN", "There must stay one active administrator.");
        }
        for (String id : ids) {
            db.deleteUserRoles(id);
            db.deleteUserAgreements(id);
            db.deleteUser(id);
            sessions.invalidateOthers(id, null);
        }
        log(admin, ip, "USER_DELETE", "user", String.join(",", ids));
        privacy(admin, ids, "DELETE", null);
        return one("deleted", ids.size());
    }

    /** The same status for several users (approve the waiting ones, retire others). */
    public Map<String, Object> setStatus(Map<String, Object> p, SessionUser admin, String ip) {
        List<String> ids = list(p.get("userIds"));
        String status = text(p.get("status"));
        if (!STATUSES.contains(status)) {
            throw new ApiException(400, "BAD_STATUS", "Unknown status.");
        }
        if (!status.equals("ACTIVE")) {
            if (ids.contains(admin.id())) {
                throw new ApiException(409, "SELF", "You cannot lock yourself out.");
            }
            if (!ids.isEmpty() && db.otherActiveAdmins(ids) == 0) {
                throw new ApiException(409, "LAST_ADMIN", "There must stay one active administrator.");
            }
        }
        int changed = 0;
        for (String id : ids) {
            changed += db.setStatus(id, status);
            if (!status.equals("ACTIVE")) {
                sessions.invalidateOthers(id, null);
            }
        }
        log(admin, ip, "USER_STATUS", "user", String.join(",", ids) + " -> " + status);
        privacy(admin, ids, "STATUS", status);
        return one("changed", changed);
    }

    /** Lifts a lock after too many wrong passwords. */
    public Map<String, Object> unlock(Map<String, Object> p, SessionUser admin, String ip) {
        List<String> ids = list(p.get("userIds"));
        for (String id : ids) {
            db.unlock(id);
        }
        log(admin, ip, "USER_UNLOCK", "user", String.join(",", ids));
        return one("unlocked", ids.size());
    }

    private void privacy(SessionUser admin, List<String> targets, String action, String reason) {
        for (String target : targets) {
            db.privacyLog(admin.id(), target, action, reason, LocalDateTime.now());
        }
    }

    // --- menus -----------------------------------------------------------------------------------

    /** Every menu, the deleted ones left out, with its names in the two languages. */
    public List<Map<String, Object>> menus() {
        Map<String, Map<String, Object>> names = new HashMap<>();
        for (Map<String, Object> r : db.menuNames()) {
            names.computeIfAbsent(String.valueOf(r.get("dict_key")), k -> new LinkedHashMap<>())
                    .put(String.valueOf(r.get("lang_code")), r.get("dict_value"));
        }
        List<Map<String, Object>> rows = db.menus();
        for (Map<String, Object> m : rows) {
            m.put("names", names.getOrDefault(String.valueOf(m.get("menu_name")), Map.of()));
        }
        return rows;
    }

    /** A folder (no program) or a screen (a program) with its names; a new one is open to the administrator at once. */
    public Map<String, Object> saveMenu(Map<String, Object> p, SessionUser admin, String ip) {
        String id = required(p.get("menuId"), "The menu id", 50);
        if (!MENU_ID.matcher(id).matches()) {
            throw new ApiException(400, "BAD_ID", "The menu id is lowercase letters, numbers and _ (it is the path of the screen).");
        }
        String parent = orNull(atMost(text(p.get("parentId")), "The parent", 50));
        String program = orNull(atMost(text(p.get("programId")), "The program", 100));
        boolean screen = "screen".equals(text(p.get("type")));
        if (screen && program == null) {
            throw new ApiException(400, "REQUIRED", "A screen needs a program.");
        }
        if (!screen && program != null) {
            throw new ApiException(400, "BAD_TYPE", "A folder has no program.");
        }
        String nameEn = required(p.get("nameEn"), "The English name", 1000);
        String nameKo = required(p.get("nameKo"), "The Korean name", 1000);
        if (parent != null) {
            List<String> row = db.menuProgram(parent);
            if (row.isEmpty()) {
                throw new ApiException(404, "NOT_FOUND", "There is no such parent.");
            }
            if (row.get(0) != null) {
                throw new ApiException(400, "BAD_PARENT", "A screen cannot hold other menus.");
            }
            int guard = 0;
            for (String up = parent; up != null && guard++ < 100; up = db.menuParent(up)) {
                if (up.equals(id)) {
                    throw new ApiException(400, "BAD_PARENT", "A menu cannot go inside itself.");
                }
            }
        }
        boolean isNew = Boolean.TRUE.equals(p.get("isNew"));
        if (isNew && db.menuAny(id) > 0) {
            throw new ApiException(409, "DUPLICATE", "That menu id is taken.");
        }
        if (!isNew && db.menuLive(id) == 0) {
            throw new ApiException(404, "NOT_FOUND", "There is no such menu.");
        }
        int order = integer(p.get("sortOrder"), 999);
        int active = flagOn(p.get("active")) ? 1 : 0;
        String key = "menu." + id;
        if (isNew) {
            db.insertMenu(id, parent, key, program, order, active);
            db.grantAdmin(id);
        } else {
            db.updateMenu(id, parent, program, order, active);
        }
        db.putDictionary(key, "en", nameEn);
        db.putDictionary(key, "ko", nameKo);
        log(admin, ip, "MENU_SAVE", "menu", id);
        return one("menuId", id);
    }

    public void deleteMenu(Map<String, Object> p, SessionUser admin, String ip) {
        String id = text(p.get("menuId"));
        if (db.menuChildren(id) > 0) {
            throw new ApiException(409, "HAS_CHILDREN", "Delete or move the menus inside first.");
        }
        if (db.deleteMenu(id) == 0) {
            throw new ApiException(404, "NOT_FOUND", "There is no such menu.");
        }
        db.deleteMenuGrants(id);
        log(admin, ip, "MENU_DELETE", "menu", id);
    }

    /** One step up or down among the menus of the same parent. */
    public void moveMenu(Map<String, Object> p, SessionUser admin, String ip) {
        String id = text(p.get("menuId"));
        if (db.menuLive(id) == 0) {
            throw new ApiException(404, "NOT_FOUND", "There is no such menu.");
        }
        List<String> siblings = new ArrayList<>(db.siblings(db.menuParent(id)));
        int at = siblings.indexOf(id);
        int to = at + (integer(p.get("direction"), 1) < 0 ? -1 : 1);
        if (to < 0 || to >= siblings.size()) {
            return;
        }
        siblings.add(to, siblings.remove(at));
        for (int i = 0; i < siblings.size(); i++) {
            db.setOrder(siblings.get(i), (i + 1) * 10);
        }
        log(admin, ip, "MENU_MOVE", "menu", id);
    }
}
