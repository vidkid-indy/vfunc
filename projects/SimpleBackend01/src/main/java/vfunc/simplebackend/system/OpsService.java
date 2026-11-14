// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.system;

import static vfunc.simplebackend.common.Input.atMost;
import static vfunc.simplebackend.common.Input.orNull;
import static vfunc.simplebackend.common.Input.text;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.LocalTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vfunc.simplebackend.api.ApiException;
import vfunc.simplebackend.auth.AuthService;
import vfunc.simplebackend.auth.SessionUser;
import vfunc.simplebackend.auth.UserSessions;
import vfunc.simplebackend.common.Dates;

/**
 * The operations screens: batch jobs and their log, the audit log of what was done to personal data, the
 * "move" of the tables (this sample only counts the rows: it never writes anything to another database),
 * the access log and the menu log. All of it is for the administrator.
 */
@Service
@Transactional
public class OpsService {

    private static final Pattern DAY = Pattern.compile("^\\d{4}-\\d{2}-\\d{2}$");

    /** The jobs there are: key, name, schedule, description. */
    private static final List<String[]> JOBS = List.of(
            new String[] {"DORMANT_CHECK", "Dormant account check", "Every day 03:00", "Accounts that have not signed in for a year become dormant."},
            new String[] {"LOG_CLEANUP", "Log cleanup", "Every Sunday 04:00", "Access logs older than 90 days are removed."},
            new String[] {"BACKUP", "Database backup", "Every day 02:00", "Copies the database to a safe place."});

    /**
     * The tables the move lists, in the order a real database takes them (the ones others refer to first). The names
     * and the counting statements are fixed here: a name from a request is looked up in this list, never put into SQL.
     */
    private static final Map<String, String> TABLES = new LinkedHashMap<>();

    static {
        for (String t : new String[] {"tb_roles", "tb_users", "tb_user_roles", "tb_user_agreements", "tb_menus", "tb_role_menus",
            "tb_common_code_groups", "tb_common_codes", "tb_config", "tb_dictionaries", "tb_sys_messages", "tb_licenses", "tb_boards",
            "tb_apis", "tb_api_history", "tb_batch_logs", "tb_access_logs", "tb_privacy_access_logs", "tb_dormant_users"}) {
            TABLES.put(t, "SELECT COUNT(*) FROM " + t);
        }
    }

    private final SystemMapper db;
    private final JdbcTemplate jdbc;
    private final AuthService auth;
    private final UserSessions sessions;

    public OpsService(SystemMapper db, JdbcTemplate jdbc, AuthService auth, UserSessions sessions) {
        this.db = db;
        this.jdbc = jdbc;
        this.auth = auth;
        this.sessions = sessions;
    }

    private void log(SessionUser user, String ip, String action, String menu, String detail) {
        auth.log(user, ip, action, menu, atMost(detail, "log", 900));
    }

    // --- batch jobs ------------------------------------------------------------------------------

    public List<Map<String, Object>> jobs() {
        List<Map<String, Object>> out = new ArrayList<>();
        for (String[] j : JOBS) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("jobKey", j[0]);
            row.put("jobName", j[1]);
            row.put("schedule", j[2]);
            row.put("description", j[3]);
            out.add(row);
        }
        return out;
    }

    public Map<String, Object> run(Map<String, Object> p, SessionUser admin, String ip) {
        String key = text(p.get("jobKey"));
        String[] job = JOBS.stream().filter(j -> j[0].equals(key)).findFirst()
                .orElseThrow(() -> new ApiException(404, "NOT_FOUND", "There is no such job."));
        String status = "SUCCESS";
        int count = 0;
        String message;
        switch (key) {
            case "DORMANT_CHECK" -> {
                List<String> ids = db.inactiveUsers(admin.id(), LocalDateTime.now().minusDays(365));
                for (String id : ids) {
                    db.makeDormant(id);
                    sessions.invalidateOthers(id, null);
                }
                count = ids.size();
                message = ids.isEmpty() ? "No account was inactive for a year." : "Made dormant: " + String.join(", ", ids);
            }
            case "LOG_CLEANUP" -> {
                LocalDateTime limit = LocalDateTime.now().minusDays(90);
                count = db.oldLogs(limit);
                db.deleteOldLogs(limit);
                message = "Removed " + count + " logs older than 90 days.";
            }
            default -> {
                // This sample keeps its data in memory (demo) or in the database you give it: backing that up is the job of
                // the database server, not of this program. The job says so instead of pretending.
                status = "FAIL";
                message = "This sample does not back up the database: use the backup of your database server.";
            }
        }
        db.batchLog(job[0], job[1], status, count, atMost(message, "message", 1000), LocalDateTime.now());
        log(admin, ip, "BATCH_RUN", "batch", job[0] + " " + status);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("jobKey", job[0]);
        out.put("status", status);
        out.put("count", count);
        out.put("message", message);
        return out;
    }

    public List<Map<String, Object>> batchLogs(String jobKey) {
        return Dates.plain(db.batchLogs(orNull(atMost(text(jobKey), "The job", 50))));
    }

    /** Who did what to whose personal data (written by the user screens). */
    public List<Map<String, Object>> privacyLogs(String userId) {
        return Dates.plain(db.privacyLogs(orNull(atMost(text(userId), "The user id", 50))));
    }

    // --- the move to a real database (counting only) ---------------------------------------------

    public List<Map<String, Object>> tables() {
        List<Map<String, Object>> out = new ArrayList<>();
        for (Map.Entry<String, String> t : TABLES.entrySet()) {
            Map<String, Object> row = new LinkedHashMap<>();
            row.put("table", t.getKey());
            row.put("rows", jdbc.queryForObject(t.getValue(), Long.class));
            out.add(row);
        }
        return out;
    }

    /** Counts one table. This sample never copies data to another database; `dryRun` says so. */
    public Map<String, Object> migrate(Map<String, Object> p, SessionUser admin, String ip) {
        String name = text(p.get("table"));
        String sql = TABLES.get(name);
        if (sql == null) {
            throw new ApiException(404, "NOT_FOUND", "There is no such table.");
        }
        Long n = jdbc.queryForObject(sql, Long.class);
        log(admin, ip, "MIGRATION", "migration", name + " " + n);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("table", name);
        out.put("processed", n);
        out.put("dryRun", true);
        return out;
    }

    // --- access log and menu log -----------------------------------------------------------------

    private static LocalDate day(String text) {
        if (text.isEmpty()) {
            return null;
        }
        if (!DAY.matcher(text).matches()) {
            throw new ApiException(400, "BAD_DATE", "The dates are not right.");
        }
        try {
            return LocalDate.parse(text);
        } catch (DateTimeParseException e) {
            throw new ApiException(400, "BAD_DATE", "The dates are not right.");
        }
    }

    /** The two days as the start of the first and the end of the last. */
    private static LocalDateTime[] period(Object from, Object to) {
        LocalDate a = day(text(from));
        LocalDate b = day(text(to));
        if (a != null && b != null && a.isAfter(b)) {
            throw new ApiException(400, "BAD_DATE", "The dates are not right.");
        }
        return new LocalDateTime[] {a == null ? null : a.atStartOfDay(), b == null ? null : b.atTime(LocalTime.of(23, 59, 59))};
    }

    public Map<String, Object> accessLogs(Map<String, String> q) {
        LocalDateTime[] range = period(q.get("from"), q.get("to"));
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("items", Dates.plain(db.accessLogs(range[0], range[1], orNull(atMost(text(q.get("userId")), "The user", 50)),
                orNull(atMost(text(q.get("action")), "The action", 30)))));
        out.put("actions", db.actionTypes());
        return out;
    }

    /** How often each menu was opened, by how many people, in a period. */
    public List<Map<String, Object>> menuLogs(Map<String, String> q) {
        LocalDateTime[] range = period(q.get("from"), q.get("to"));
        return Dates.plain(db.menuLogs(range[0], range[1]));
    }
}
