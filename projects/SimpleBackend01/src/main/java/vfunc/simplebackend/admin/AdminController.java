// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.admin;

import static vfunc.simplebackend.common.Input.body;

import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import java.util.List;
import java.util.Map;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vfunc.simplebackend.auth.AuthService;
import vfunc.simplebackend.auth.SessionSupport;
import vfunc.simplebackend.auth.SessionUser;

/**
 * codes.*, roles.*, rolemenus.*, users.*, menus.*. Reading codes, roles and the menus of a role is for any
 * signed-in user; everything else is for the administrator, which the gate (Calls.java) enforces and each
 * method asks again.
 */
@RestController
public class AdminController {

    private static final String ADMIN = "R_ADMIN";

    private final AdminService admin;
    private final SessionSupport session;
    private final AuthService auth;

    public AdminController(AdminService admin, SessionSupport session, AuthService auth) {
        this.admin = admin;
        this.session = session;
        this.auth = auth;
    }

    private SessionUser reader() {
        return session.require();
    }

    private SessionUser admin() {
        return session.requireRole(ADMIN);
    }

    private static String ip(HttpServletRequest http) {
        return SessionSupport.ip(http);
    }

    // --- common codes ----------------------------------------------------------------------------

    @GetMapping("/api/codes/groups")
    public List<Map<String, Object>> groups(@RequestParam(name = "q", required = false) String q) {
        reader();
        return admin.groups(q);
    }

    @GetMapping("/api/codes")
    public List<Map<String, Object>> codes(@RequestParam(name = "groupId", required = false) String groupId) {
        reader();
        return admin.codes(groupId);
    }

    @PostMapping("/api/codes/groups/save")
    public Map<String, Object> saveGroup(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        return admin.saveGroup(body(p), admin(), ip(http));
    }

    @PostMapping("/api/codes/groups/delete")
    public ResponseEntity<Void> deleteGroup(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        admin.deleteGroup(body(p), admin(), ip(http));
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/api/codes/save")
    public Map<String, Object> saveCode(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        return admin.saveCode(body(p), admin(), ip(http));
    }

    @PostMapping("/api/codes/delete")
    public ResponseEntity<Void> deleteCode(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        admin.deleteCode(body(p), admin(), ip(http));
        return ResponseEntity.noContent().build();
    }

    // --- roles -----------------------------------------------------------------------------------

    @GetMapping("/api/roles")
    public List<Map<String, Object>> roles() {
        reader();
        return admin.roles();
    }

    @PostMapping("/api/roles/save")
    public Map<String, Object> saveRole(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        return admin.saveRole(body(p), admin(), ip(http));
    }

    @PostMapping("/api/roles/delete")
    public ResponseEntity<Void> deleteRoles(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        admin.deleteRoles(body(p), admin(), ip(http));
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/api/rolemenus")
    public List<String> roleMenus(@RequestParam(name = "roleId", required = false) String roleId) {
        reader();
        return admin.roleMenus(roleId);
    }

    @PostMapping("/api/rolemenus/save")
    public ResponseEntity<Void> saveRoleMenus(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        admin.saveRoleMenus(body(p), admin(), ip(http));
        return ResponseEntity.noContent().build();
    }

    // --- users -----------------------------------------------------------------------------------

    @GetMapping("/api/users")
    public List<Map<String, Object>> users(@RequestParam Map<String, String> query) {
        admin();
        return admin.searchUsers(query);
    }

    @PostMapping("/api/users/save")
    public Map<String, Object> saveUser(@RequestBody(required = false) Map<String, Object> p,
                                        HttpServletRequest http, HttpServletResponse response) {
        SessionUser me = admin();
        Map<String, Object> saved = admin.saveUser(body(p), me, ip(http));
        if (me.id().equals(saved.get("userId"))) { // the administrator changed their own data: the session follows
            SessionUser now = auth.current(me);
            if (now != null) {
                session.replace(http, response, now);
            }
        }
        return saved;
    }

    @PostMapping("/api/users/delete")
    public Map<String, Object> deleteUsers(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        return admin.deleteUsers(body(p), admin(), ip(http));
    }

    @PostMapping("/api/users/status")
    public Map<String, Object> setStatus(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        return admin.setStatus(body(p), admin(), ip(http));
    }

    @PostMapping("/api/users/unlock")
    public Map<String, Object> unlock(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        return admin.unlock(body(p), admin(), ip(http));
    }

    // --- menus -----------------------------------------------------------------------------------

    @GetMapping("/api/menus")
    public List<Map<String, Object>> menus() {
        admin();
        return admin.menus();
    }

    @PostMapping("/api/menus/save")
    public Map<String, Object> saveMenu(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        return admin.saveMenu(body(p), admin(), ip(http));
    }

    @PostMapping("/api/menus/delete")
    public ResponseEntity<Void> deleteMenu(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        admin.deleteMenu(body(p), admin(), ip(http));
        return ResponseEntity.noContent().build();
    }

    @PostMapping("/api/menus/move")
    public ResponseEntity<Void> moveMenu(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        admin.moveMenu(body(p), admin(), ip(http));
        return ResponseEntity.noContent().build();
    }
}
