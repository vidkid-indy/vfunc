// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.content;

import java.util.ArrayList;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import org.springframework.stereotype.Service;
import vfunc.simplebackend.data.ContentMapper;

/** The settings of tb_config and the password rules they hold. */
@Service
public class ConfigService {

    private final ContentMapper mapper;

    public ConfigService(ContentMapper mapper) {
        this.mapper = mapper;
    }

    public String get(String key, String fallback) {
        String value = mapper.configValue(key);
        return value == null ? fallback : value;
    }

    public int getInt(String key, int fallback) {
        try {
            return Integer.parseInt(get(key, String.valueOf(fallback)).trim());
        } catch (NumberFormatException e) {
            return fallback;
        }
    }

    public Map<String, String> all() {
        Map<String, String> out = new HashMap<>();
        for (Map<String, Object> row : mapper.configPairs()) {
            out.put(String.valueOf(row.get("config_key")), String.valueOf(row.get("config_value")));
        }
        return out;
    }

    /** The password rules as the screens read them: { minLength, number, upper, special }. */
    public Map<String, Object> passwordPolicy(Map<String, String> settings) {
        Map<String, Object> out = new java.util.LinkedHashMap<>();
        int min = 8;
        try {
            min = Integer.parseInt(settings.getOrDefault("PW_MIN_LENGTH", "8").trim());
        } catch (NumberFormatException e) {
            // keep 8
        }
        out.put("minLength", min);
        out.put("number", "Y".equals(settings.get("PW_REQUIRE_NUMBER")));
        out.put("upper", "Y".equals(settings.get("PW_REQUIRE_UPPER")));
        out.put("special", "Y".equals(settings.get("PW_REQUIRE_SPECIAL")));
        return out;
    }

    /** The names of the rules a password breaks, in the order the screens list them (empty: it is good). */
    public List<String> brokenRules(String password, String confirm, boolean checkConfirm) {
        Map<String, Object> policy = passwordPolicy(all());
        String text = password == null ? "" : password;
        List<String> broken = new ArrayList<>();
        // bcrypt reads 72 bytes only (the rest would be ignored), and a huge password is a cheap way to burn CPU:
        // 64 letters and 72 bytes (UTF-8) at most.
        if (text.length() < (Integer) policy.get("minLength") || text.length() > 64
                || text.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) {
            broken.add("length");
        }
        if (!text.matches(".*[a-z].*")) {
            broken.add("lower");
        }
        if ((Boolean) policy.get("upper") && !text.matches(".*[A-Z].*")) {
            broken.add("upper");
        }
        if ((Boolean) policy.get("number") && !text.matches(".*[0-9].*")) {
            broken.add("number");
        }
        if ((Boolean) policy.get("special") && !text.matches(".*[^A-Za-z0-9].*")) {
            broken.add("special");
        }
        if (checkConfirm && (text.isEmpty() || !text.equals(confirm))) {
            broken.add("match");
        }
        return broken;
    }
}
