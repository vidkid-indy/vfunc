// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.system;

import static vfunc.simplebackend.common.Input.body;

import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Map;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import vfunc.simplebackend.auth.SessionSupport;
import vfunc.simplebackend.auth.SessionUser;

/**
 * config.save, sysmessages.*, dictionary.*, licenses.*, apis.*, batch.*, privacy.logs, migration.*,
 * accesslogs.search, menulogs.summary. The gate (Calls.java) decides first; each method asks again for the roles.
 * Reading the licenses is for any signed-in user; the API list is for the administrator and the developer
 * (deleting an API only for the administrator); everything else is for the administrator.
 */
@RestController
public class SystemController {

    private static final String ADMIN = "R_ADMIN";
    private static final String DEV = "R_DEV";

    private final SystemService system;
    private final OpsService ops;
    private final SessionSupport session;

    public SystemController(SystemService system, OpsService ops, SessionSupport session) {
        this.system = system;
        this.ops = ops;
        this.session = session;
    }

    private SessionUser admin() {
        return session.requireRole(ADMIN);
    }

    private SessionUser apiUser() {
        return session.requireRole(ADMIN, DEV);
    }

    private static String ip(HttpServletRequest http) {
        return SessionSupport.ip(http);
    }

    // --- system ----------------------------------------------------------------------------------

    @PostMapping("/api/config/save")
    public Map<String, Object> saveConfig(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        return system.saveConfig(body(p), admin(), ip(http));
    }

    @GetMapping("/api/sysmessages")
    public List<Map<String, Object>> messages(@RequestParam Map<String, String> q) {
        admin();
        return system.messages(q);
    }

    @PostMapping("/api/sysmessages/save")
    public Map<String, Object> saveMessage(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        return system.saveMessage(body(p), admin(), ip(http));
    }

    @PostMapping("/api/sysmessages/delete")
    public Map<String, Object> deleteMessage(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        return system.deleteMessage(body(p), admin(), ip(http));
    }

    @GetMapping("/api/dictionary/all")
    public List<Map<String, Object>> dictionary(@RequestParam(name = "q", required = false) String q) {
        admin();
        return system.dictionary(q);
    }

    @PostMapping("/api/dictionary/save")
    public Map<String, Object> saveKey(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        return system.saveKey(body(p), admin(), ip(http));
    }

    @PostMapping("/api/dictionary/delete")
    public Map<String, Object> deleteKeys(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        return system.deleteKeys(body(p), admin(), ip(http));
    }

    @GetMapping("/api/licenses")
    public List<Map<String, Object>> licenses(@RequestParam Map<String, String> q) {
        session.require();
        return system.licenses(q);
    }

    @PostMapping("/api/licenses/save")
    public Map<String, Object> saveLicense(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        return system.saveLicense(body(p), admin(), ip(http));
    }

    @PostMapping("/api/licenses/delete")
    public Map<String, Object> deleteLicenses(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        return system.deleteLicenses(body(p), admin(), ip(http));
    }

    // --- the API list ----------------------------------------------------------------------------

    @GetMapping("/api/apis")
    public List<Map<String, Object>> apis(@RequestParam Map<String, String> q) {
        apiUser();
        return system.apis(q);
    }

    @GetMapping("/api/apis/groups")
    public List<String> apiGroups() {
        apiUser();
        return system.apiGroups();
    }

    @GetMapping("/api/apis/history")
    public List<Map<String, Object>> apiHistory(@RequestParam(name = "apiId", required = false) String apiId) {
        apiUser();
        return system.apiHistory(apiId);
    }

    @PostMapping("/api/apis/save")
    public Map<String, Object> saveApi(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        return system.saveApi(body(p), apiUser(), ip(http));
    }

    @PostMapping("/api/apis/delete")
    public Map<String, Object> deleteApis(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        return system.deleteApis(body(p), admin(), ip(http));
    }

    @PostMapping("/api/apis/import")
    public Map<String, Object> importApis(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        return system.importApis(body(p), apiUser(), ip(http));
    }

    // --- operations ------------------------------------------------------------------------------

    @GetMapping("/api/batch/jobs")
    public List<Map<String, Object>> jobs() {
        admin();
        return ops.jobs();
    }

    @PostMapping("/api/batch/run")
    public Map<String, Object> run(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        return ops.run(body(p), admin(), ip(http));
    }

    @GetMapping("/api/batch/logs")
    public List<Map<String, Object>> batchLogs(@RequestParam(name = "jobKey", required = false) String jobKey) {
        admin();
        return ops.batchLogs(jobKey);
    }

    @GetMapping("/api/privacy/logs")
    public List<Map<String, Object>> privacyLogs(@RequestParam(name = "userId", required = false) String userId) {
        admin();
        return ops.privacyLogs(userId);
    }

    @GetMapping("/api/migration/tables")
    public List<Map<String, Object>> tables() {
        admin();
        return ops.tables();
    }

    @PostMapping("/api/migration/run")
    public Map<String, Object> migrate(@RequestBody(required = false) Map<String, Object> p, HttpServletRequest http) {
        return ops.migrate(body(p), admin(), ip(http));
    }

    @GetMapping("/api/accesslogs")
    public Map<String, Object> accessLogs(@RequestParam Map<String, String> q) {
        admin();
        return ops.accessLogs(q);
    }

    @GetMapping("/api/menulogs")
    public List<Map<String, Object>> menuLogs(@RequestParam Map<String, String> q) {
        admin();
        return ops.menuLogs(q);
    }
}
