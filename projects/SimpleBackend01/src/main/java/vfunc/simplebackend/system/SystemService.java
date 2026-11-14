// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.system;

import static vfunc.simplebackend.common.Input.atMost;
import static vfunc.simplebackend.common.Input.list;
import static vfunc.simplebackend.common.Input.orNull;
import static vfunc.simplebackend.common.Input.required;
import static vfunc.simplebackend.common.Input.text;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vfunc.simplebackend.api.ApiException;
import vfunc.simplebackend.auth.AuthService;
import vfunc.simplebackend.auth.SessionUser;
import vfunc.simplebackend.common.Dates;
import vfunc.simplebackend.content.ConfigService;

/**
 * The system screens: settings, system messages (terms, privacy), the dictionary, licenses and the API list.
 * The rules are those of the mock server (system.js). Who may call what is decided by the gate (Calls.java)
 * and again by the controller; the values are checked here whatever the screen offered.
 */
@Service
@Transactional
public class SystemService {

    private static final Pattern VERSION = Pattern.compile("^\\d{1,3}\\.\\d{1,3}$");
    private static final List<String> LANGS = List.of("en", "ko");
    private static final Pattern KEY = Pattern.compile("^[a-z][a-z0-9_.]{1,60}$");
    private static final Pattern MESSAGE_KEY = Pattern.compile("^[A-Z][A-Z0-9_]{2,40}$");
    private static final Pattern API_ID = Pattern.compile("^[A-Z][A-Z0-9_]{2,60}$");
    private static final Pattern API_VERSION = Pattern.compile("^v\\d{1,3}(\\.\\d{1,3}){0,2}$");
    private static final Pattern EMAIL = Pattern.compile("^[^\\s@]+@[^\\s@]+\\.[^\\s@]+$");
    private static final Pattern DAY = Pattern.compile("^\\d{4}-\\d{2}-\\d{2}$");
    private static final Pattern WEB = Pattern.compile("^https?://[^\\s]+$", Pattern.CASE_INSENSITIVE);
    private static final List<String> METHODS = List.of("GET", "POST", "PUT", "PATCH", "DELETE");
    private static final List<String> API_STATUSES = List.of("ACTIVE", "DEPRECATED", "STOPPED");
    private static final List<String> DEV_STATUSES = List.of("READY", "DOING", "DONE");
    private static final List<String> CHANGES = List.of("INITIAL", "PARAM_CHANGED", "URL_CHANGED", "DEPRECATED", "FIX");

    private final SystemMapper db;
    private final ConfigService config;
    private final AuthService auth;

    public SystemService(SystemMapper db, ConfigService config, AuthService auth) {
        this.db = db;
        this.config = config;
        this.auth = auth;
    }

    private void log(SessionUser user, String ip, String action, String menu, String detail) {
        auth.log(user, ip, action, menu, atMost(detail, "log", 900));
    }

    private static Map<String, Object> one(String key, Object value) {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put(key, value);
        return out;
    }

    // --- settings --------------------------------------------------------------------------------

    /** What each setting accepts: the server checks the value, whatever the screen offered. */
    private String checkSetting(String key, String value) {
        ApiException bad = new ApiException(400, "BAD_VALUE", "That value is not allowed for " + key + ".");
        switch (key) {
            case "AUTO_APPROVE_USER", "LNB_DEFAULT_OPEN" -> {
                if (!value.equals("true") && !value.equals("false")) {
                    throw bad;
                }
            }
            case "PW_REQUIRE_NUMBER", "PW_REQUIRE_UPPER", "PW_REQUIRE_SPECIAL" -> {
                if (!value.equals("Y") && !value.equals("N")) {
                    throw bad;
                }
            }
            case "MAX_TABS" -> number(value, 1, 20, bad);
            case "LOGIN_FAIL_LIMIT" -> number(value, 1, 20, bad);
            case "LOGIN_LOCK_MINUTES" -> number(value, 1, 1440, bad);
            case "PW_MIN_LENGTH" -> number(value, 4, 64, bad);
            case "TERMS_MSG_KEY", "PRIVACY_MSG_KEY" -> {
                if (db.messageExists(value) == 0) {
                    throw bad;
                }
            }
            case "PRIVACY_OFFICER_EMAIL" -> {
                if (!EMAIL.matcher(value).matches() || value.length() > 200) {
                    throw bad;
                }
            }
            default -> {
                if (value.length() > 200) {
                    throw bad;
                }
            }
        }
        return value;
    }

    private static void number(String value, int min, int max, ApiException bad) {
        if (!value.matches("^[0-9]{1,5}$") || Integer.parseInt(value) < min || Integer.parseInt(value) > max) {
            throw bad;
        }
    }

    public Map<String, Object> saveConfig(Map<String, Object> p, SessionUser admin, String ip) {
        String key = required(p.get("key"), "The key", 100);
        if (db.configExists(key) == 0) {
            throw new ApiException(404, "NOT_FOUND", "There is no such setting.");
        }
        db.setConfig(key, checkSetting(key, text(p.get("value"))));
        log(admin, ip, "CONFIG_SAVE", "settings", key);
        return one("key", key);
    }

    // --- system messages -------------------------------------------------------------------------

    public List<Map<String, Object>> messages(Map<String, String> q) {
        return Dates.plain(db.messages(orNull(atMost(text(q.get("key")), "The key", 100)), orNull(atMost(text(q.get("lang")), "The language", 10))));
    }

    /** Adds a version of a message, or changes one (the key, version and language name it). */
    public Map<String, Object> saveMessage(Map<String, Object> p, SessionUser admin, String ip) {
        String key = required(p.get("key"), "The key", 100);
        String version = required(p.get("version"), "The version", 20);
        String lang = text(p.get("lang"));
        if (!MESSAGE_KEY.matcher(key).matches()) {
            throw new ApiException(400, "BAD_ID", "The key is capital letters, digits and _.");
        }
        if (!VERSION.matcher(version).matches()) {
            throw new ApiException(400, "BAD_VALUE", "The version looks like 1.0.");
        }
        if (!LANGS.contains(lang)) {
            throw new ApiException(400, "BAD_VALUE", "The language is unknown.");
        }
        String title = required(p.get("title"), "The title", 300);
        String content = required(p.get("content"), "The text", 100000);
        String applyText = text(p.get("applyDate")).isEmpty() ? LocalDate.now().toString() : text(p.get("applyDate"));
        LocalDate apply = day(applyText);
        Integer old = db.messageDeleted(key, version, lang);
        boolean isNew = Boolean.TRUE.equals(p.get("isNew"));
        if (isNew && old != null && old == 0) {
            throw new ApiException(409, "DUPLICATE", "That version is already there.");
        }
        if (!isNew && old == null) {
            throw new ApiException(404, "NOT_FOUND", "There is no such message.");
        }
        if (old != null) {
            db.updateMessage(key, version, lang, title, content, apply);
        } else {
            db.insertMessage(key, version, lang, title, content, apply, LocalDateTime.now());
        }
        log(admin, ip, "SYSMESSAGE_SAVE", "sysmessage", key + " " + version + " " + lang);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("key", key);
        out.put("version", version);
        out.put("lang", lang);
        return out;
    }

    private static LocalDate day(String text) {
        if (!DAY.matcher(text).matches()) {
            throw new ApiException(400, "BAD_DATE", "The date is not right.");
        }
        try {
            return LocalDate.parse(text);
        } catch (DateTimeParseException e) {
            throw new ApiException(400, "BAD_DATE", "The date is not right.");
        }
    }

    /** A version is deleted (marked); the last one of a message the settings use stays. */
    public Map<String, Object> deleteMessage(Map<String, Object> p, SessionUser admin, String ip) {
        String key = text(p.get("key"));
        String version = text(p.get("version"));
        String lang = text(p.get("lang"));
        Integer old = db.messageDeleted(key, version, lang);
        if (old == null || old != 0) {
            throw new ApiException(404, "NOT_FOUND", "There is no such message.");
        }
        Map<String, String> used = config.all();
        if (db.messageVersions(key, lang) <= 1 && (key.equals(used.get("TERMS_MSG_KEY")) || key.equals(used.get("PRIVACY_MSG_KEY")))) {
            throw new ApiException(409, "IN_USE", "The settings use this message.");
        }
        db.deleteMessage(key, version, lang);
        log(admin, ip, "SYSMESSAGE_DELETE", "sysmessage", key + " " + version + " " + lang);
        return one("deleted", 1);
    }

    // --- the dictionary --------------------------------------------------------------------------

    /** The dictionary as rows of { key, en, ko }. */
    public List<Map<String, Object>> dictionary(String q) {
        Map<String, Map<String, Object>> rows = new LinkedHashMap<>();
        for (Map<String, Object> r : db.dictionary()) {
            Map<String, Object> row = rows.computeIfAbsent(String.valueOf(r.get("dict_key")), k -> {
                Map<String, Object> fresh = new LinkedHashMap<>();
                fresh.put("key", k);
                fresh.put("en", "");
                fresh.put("ko", "");
                return fresh;
            });
            row.put(String.valueOf(r.get("lang_code")), r.get("dict_value"));
        }
        String needle = atMost(text(q), "The search", 100).toLowerCase();
        List<Map<String, Object>> out = new ArrayList<>();
        for (Map<String, Object> row : rows.values()) {
            String hay = (row.get("key") + " " + row.get("en") + " " + row.get("ko")).toLowerCase();
            if (needle.isEmpty() || hay.contains(needle)) {
                out.add(row);
            }
        }
        return out;
    }

    public Map<String, Object> saveKey(Map<String, Object> p, SessionUser admin, String ip) {
        String key = required(p.get("key"), "The key", 100);
        if (!KEY.matcher(key).matches()) {
            throw new ApiException(400, "BAD_ID", "The key is lower case letters, digits, _ and .");
        }
        String en = required(p.get("en"), "The English text", 1000);
        String ko = required(p.get("ko"), "The Korean text", 1000);
        boolean there = db.keyExists(key) > 0;
        boolean isNew = Boolean.TRUE.equals(p.get("isNew"));
        if (isNew && there) {
            throw new ApiException(409, "DUPLICATE", "That key is already there.");
        }
        if (!isNew && !there) {
            throw new ApiException(404, "NOT_FOUND", "There is no such key.");
        }
        db.putKey(key, "en", en);
        db.putKey(key, "ko", ko);
        log(admin, ip, "DICTIONARY_SAVE", "dictionary", key);
        return one("key", key);
    }

    /** A key a menu, a code or a group names stays: the screens would show the key itself. */
    public Map<String, Object> deleteKeys(Map<String, Object> p, SessionUser admin, String ip) {
        List<String> keys = list(p.get("keys"));
        if (keys.isEmpty()) {
            throw new ApiException(400, "REQUIRED", "Choose a key.");
        }
        for (String key : keys) {
            if (db.keyUses(key) > 0) {
                throw new ApiException(409, "IN_USE", "A menu or a code uses " + atMost(key, "The key", 100) + ".");
            }
        }
        keys.forEach(db::deleteKey);
        log(admin, ip, "DICTIONARY_DELETE", "dictionary", String.join(",", keys));
        return one("deleted", keys.size());
    }

    // --- licenses --------------------------------------------------------------------------------

    public List<Map<String, Object>> licenses(Map<String, String> q) {
        return db.licenses(orNull(atMost(text(q.get("q")), "The search", 100)), orNull(atMost(text(q.get("type")), "The license", 50)));
    }

    public Map<String, Object> saveLicense(Map<String, Object> p, SessionUser admin, String ip) {
        SystemMapper.License license = new SystemMapper.License();
        license.name = required(p.get("libraryName"), "The library", 200);
        license.type = required(p.get("licenseType"), "The license", 50);
        String url = atMost(text(p.get("homepageUrl")), "The address", 500);
        if (!url.isEmpty() && !WEB.matcher(url).matches()) {
            throw new ApiException(400, "BAD_VALUE", "The address is http or https.");
        }
        license.url = orNull(url);
        license.version = orNull(atMost(text(p.get("version")), "The version", 50));
        license.scope = orNull(atMost(text(p.get("usedScope")), "The scope", 500));
        license.copyright = orNull(atMost(text(p.get("copyrightNotice")), "The copyright", 1000));
        license.text = orNull(atMost(text(p.get("licenseText")), "The license text", 100000));
        license.active = Boolean.FALSE.equals(p.get("isActive")) ? 0 : 1;
        String id = text(p.get("id"));
        if (!id.isEmpty()) {
            long number;
            try {
                number = Long.parseLong(id);
            } catch (NumberFormatException e) {
                throw new ApiException(404, "NOT_FOUND", "There is no such license.");
            }
            if (db.licenseExists(number) == 0) {
                throw new ApiException(404, "NOT_FOUND", "There is no such license.");
            }
            license.id = number;
            db.updateLicense(license);
        } else {
            db.insertLicense(license);
        }
        log(admin, ip, "LICENSE_SAVE", "license", license.name);
        return one("name", license.name);
    }

    public Map<String, Object> deleteLicenses(Map<String, Object> p, SessionUser admin, String ip) {
        List<Long> ids = new ArrayList<>();
        for (String id : list(p.get("ids"))) {
            try {
                long n = Long.parseLong(id);
                if (n > 0) {
                    ids.add(n);
                }
            } catch (NumberFormatException e) {
                // not a number: left out
            }
        }
        if (ids.isEmpty()) {
            throw new ApiException(400, "REQUIRED", "Choose a license.");
        }
        ids.forEach(db::deleteLicense);
        log(admin, ip, "LICENSE_DELETE", "license", ids.toString());
        return one("deleted", ids.size());
    }

    // --- the API list ----------------------------------------------------------------------------

    public List<Map<String, Object>> apis(Map<String, String> q) {
        return Dates.plain(db.apis(orNull(atMost(text(q.get("q")), "The search", 100)), orNull(atMost(text(q.get("group")), "The group", 50)),
                orNull(atMost(text(q.get("status")), "The status", 20))));
    }

    public List<String> apiGroups() {
        return db.apiGroups();
    }

    public List<Map<String, Object>> apiHistory(String id) {
        return Dates.plain(db.apiHistory(atMost(text(id), "The id", 100)));
    }

    /** One API row, checked; `existingVersion` is the version it has now (a new one keeps it when none is given). */
    private Map<String, String> apiRow(Map<String, Object> in, String existingVersion) {
        Map<String, String> out = new LinkedHashMap<>();
        out.put("id", atMost(text(in.get("apiId")), "The id", 100));
        out.put("group", required(in.get("group"), "The group", 50));
        out.put("name", required(in.get("name"), "The name", 200));
        out.put("method", text(in.get("method")).isEmpty() ? "GET" : text(in.get("method")).toUpperCase());
        out.put("url", required(in.get("url"), "The path", 300));
        out.put("forms", orNull(atMost(text(in.get("usedInForms")), "The screens", 500)));
        out.put("version", !text(in.get("version")).isEmpty() ? text(in.get("version")) : existingVersion != null ? existingVersion : "v1.0");
        out.put("status", text(in.get("status")).isEmpty() ? "ACTIVE" : text(in.get("status")));
        out.put("devStatus", text(in.get("devStatus")).isEmpty() ? "READY" : text(in.get("devStatus")));
        out.put("developer", orNull(atMost(text(in.get("developerId")), "The developer", 50)));
        out.put("description", orNull(atMost(text(in.get("description")), "The description", 1000)));
        if (!API_ID.matcher(out.get("id")).matches()) {
            throw new ApiException(400, "BAD_ID", "The id is capital letters, digits and _.");
        }
        if (!METHODS.contains(out.get("method"))) {
            throw new ApiException(400, "BAD_VALUE", "The method is unknown.");
        }
        if (!API_STATUSES.contains(out.get("status")) || !DEV_STATUSES.contains(out.get("devStatus"))) {
            throw new ApiException(400, "BAD_STATUS", "The status is unknown.");
        }
        if (!out.get("url").startsWith("/")) {
            throw new ApiException(400, "BAD_VALUE", "The path starts with /.");
        }
        if (!API_VERSION.matcher(out.get("version")).matches()) {
            throw new ApiException(400, "BAD_VALUE", "The version looks like v1.0.");
        }
        return out;
    }

    private void insertApi(Map<String, String> r, LocalDateTime now) {
        db.insertApi(r.get("id"), r.get("group"), r.get("name"), r.get("method"), r.get("url"), r.get("forms"), r.get("version"),
                r.get("status"), r.get("devStatus"), r.get("developer"), r.get("description"), now);
    }

    /** Adds an API, or changes one; a change of the version or a change note goes to its history. */
    public Map<String, Object> saveApi(Map<String, Object> p, SessionUser user, String ip) {
        String id = text(p.get("apiId"));
        List<String> versions = db.apiVersion(id);
        boolean existing = !versions.isEmpty();
        boolean isNew = Boolean.TRUE.equals(p.get("isNew"));
        if (isNew && existing) {
            throw new ApiException(409, "DUPLICATE", "That id is already there.");
        }
        if (!isNew && !existing) {
            throw new ApiException(404, "NOT_FOUND", "There is no such API.");
        }
        Map<String, String> row = apiRow(p, existing ? versions.get(0) : null);
        String type = text(p.get("changeType")).isEmpty() ? (existing ? "PARAM_CHANGED" : "INITIAL") : text(p.get("changeType"));
        if (!CHANGES.contains(type)) {
            throw new ApiException(400, "BAD_VALUE", "The kind of change is unknown.");
        }
        String note = atMost(text(p.get("changeLog")), "The note", 1000);
        if (existing && !row.get("version").equals(versions.get(0)) && note.isEmpty()) {
            throw new ApiException(400, "REQUIRED", "A new version needs a change note.");
        }
        LocalDateTime now = LocalDateTime.now();
        if (existing) {
            db.updateApi(row.get("id"), row.get("group"), row.get("name"), row.get("method"), row.get("url"), row.get("forms"), row.get("version"),
                    row.get("status"), row.get("devStatus"), row.get("developer"), row.get("description"), now);
        } else {
            insertApi(row, now);
        }
        if (!existing || !note.isEmpty()) {
            db.insertHistory(row.get("id"), row.get("version"), type, note.isEmpty() ? "First version." : note, user.id(), now);
        }
        log(user, ip, "API_SAVE", "api", row.get("id"));
        return one("apiId", row.get("id"));
    }

    /** Deleting an API is for the administrator; its history goes with it. */
    public Map<String, Object> deleteApis(Map<String, Object> p, SessionUser admin, String ip) {
        List<String> ids = list(p.get("apiIds"));
        if (ids.isEmpty()) {
            throw new ApiException(400, "REQUIRED", "Choose an API.");
        }
        for (String id : ids) {
            db.deleteHistory(id);
            db.deleteApi(id);
        }
        log(admin, ip, "API_DELETE", "api", String.join(",", ids));
        return one("deleted", ids.size());
    }

    /**
     * Adds many APIs at once: new ids are added, known ids are left as they are. Each row is checked like a
     * single save; the rows that fail are named, the others still go in.
     */
    public Map<String, Object> importApis(Map<String, Object> p, SessionUser user, String ip) {
        if (!(p.get("rows") instanceof List<?> rows) || rows.isEmpty()) {
            throw new ApiException(400, "REQUIRED", "There are no rows.");
        }
        if (rows.size() > 500) {
            throw new ApiException(400, "BAD_VALUE", "At most 500 rows at a time.");
        }
        int created = 0;
        int skipped = 0;
        List<Map<String, Object>> errors = new ArrayList<>();
        for (int i = 0; i < rows.size(); i++) {
            try {
                @SuppressWarnings("unchecked")
                Map<String, Object> input = rows.get(i) instanceof Map<?, ?> m ? (Map<String, Object>) m : Map.of();
                Map<String, String> row = apiRow(input, null);
                if (!db.apiVersion(row.get("id")).isEmpty()) {
                    skipped++;
                    continue;
                }
                LocalDateTime now = LocalDateTime.now();
                insertApi(row, now);
                db.insertHistory(row.get("id"), row.get("version"), "INITIAL", "Imported.", user.id(), now);
                created++;
            } catch (ApiException e) {
                Map<String, Object> error = new LinkedHashMap<>();
                error.put("row", i + 1);
                error.put("code", e.code());
                errors.add(error);
            }
        }
        log(user, ip, "API_IMPORT", "api", created + " new, " + skipped + " known, " + errors.size() + " refused");
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("created", created);
        out.put("skipped", skipped);
        out.put("errors", errors);
        return out;
    }
}
