// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;
import vfunc.simplebackend.api.Calls;

/** B4: the rules of the system and operations screens that matter for safety (the browser tests cover the rest). */
@SpringBootTest(properties = "simplebackend.limits.auth-per-minute=100000")
@AutoConfigureMockMvc
class SystemFlowTest {

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired ObjectMapper json;
    @Autowired vfunc.simplebackend.content.ConfigService config;

    @Test
    void aPasswordOver72BytesIsRefusedBecauseBcryptWouldIgnoreTheRest() {
        // 28 letters, but 4 + 24 x 3 = 76 bytes in UTF-8
        assertTrue(config.brokenRules("Aa1!" + "가".repeat(24), null, false).contains("length"));
        // 4 + 20 x 3 = 64 bytes is fine
        assertFalse(config.brokenRules("Aa1!" + "가".repeat(20), null, false).contains("length"));
    }

    private MockHttpServletRequestBuilder post(String path, Map<String, ?> body, MockHttpSession session) throws Exception {
        MockHttpServletRequestBuilder b = MockMvcRequestBuilders.post(path).header("X-Requested-With", "vfunc")
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        return session == null ? b : b.session(session);
    }

    private MockHttpServletRequestBuilder get(String path, MockHttpSession session) {
        MockHttpServletRequestBuilder b = MockMvcRequestBuilders.get(path).header("X-Requested-With", "vfunc");
        return session == null ? b : b.session(session);
    }

    private MockHttpSession admin() throws Exception {
        MvcResult r = mvc.perform(MockMvcRequestBuilders.post("/api/auth/login").header("X-Requested-With", "vfunc")
                .contentType(MediaType.APPLICATION_JSON).content("{\"userId\":\"admin\",\"password\":\"Admin!2345\"}")).andReturn();
        assertEquals(200, r.getResponse().getStatus());
        return (MockHttpSession) r.getRequest().getSession();
    }

    private String code(MvcResult r) throws Exception {
        String text = r.getResponse().getContentAsString();
        return text.isEmpty() ? "" : json.readTree(text).path("error").path("code").asString();
    }

    @Test
    void everyCallOfTheTableHasACode() throws Exception {
        // As the administrator, no call may answer 501 or the gate's own "not found": each one is built.
        MockHttpSession admin = admin();
        for (Calls.Call call : Calls.ALL) {
            MockHttpServletRequestBuilder b = MockMvcRequestBuilders.request(call.method(), call.path()).header("X-Requested-With", "vfunc").session(admin);
            if (call.method().name().equals("POST")) {
                b.contentType(MediaType.APPLICATION_JSON).content("{}");
            }
            MvcResult r = mvc.perform(b).andReturn();
            String body = r.getResponse().getContentAsString();
            assertTrue(r.getResponse().getStatus() != 501 && !body.contains("\"Not found.\"") && !body.contains("NOT_IMPLEMENTED"),
                    call.name() + " -> " + r.getResponse().getStatus() + " " + body);
            if (call.name().equals("auth.logout")) {
                admin = admin(); // the call above ended that session
            }
        }
    }

    @Test
    void theMoveOnlyCountsAndOnlyKnownTables() throws Exception {
        MockHttpSession admin = admin();
        MvcResult ok = mvc.perform(post("/api/migration/run", Map.of("table", "tb_users"), admin)).andReturn();
        assertEquals(200, ok.getResponse().getStatus());
        assertTrue(json.readTree(ok.getResponse().getContentAsString()).path("dryRun").asBoolean());
        for (String bad : new String[] {"tb_users; DROP TABLE tb_users", "tb_users --", "TB_USERS", "tb_otp", "tb_mail_outbox", "information_schema.tables", "../x"}) {
            assertEquals("NOT_FOUND", code(mvc.perform(post("/api/migration/run", Map.of("table", bad), admin)).andReturn()), bad);
        }
        assertTrue(jdbc.queryForObject("SELECT COUNT(*) FROM tb_users", Long.class) >= 3, "nothing was dropped");
        // the secrets of the one-time codes and the mail box are not listed
        String listed = mvc.perform(get("/api/migration/tables", admin)).andReturn().getResponse().getContentAsString();
        assertFalse(listed.contains("tb_otp") || listed.contains("tb_mail_outbox"), listed);
    }

    @Test
    void aSettingChangesWhatTheServerDoesAtOnce() throws Exception {
        MockHttpSession admin = admin();
        try {
            assertEquals(200, mvc.perform(post("/api/config/save", Map.of("key", "PW_MIN_LENGTH", "value", "14"), admin)).andReturn().getResponse().getStatus());
            // a password of 12 letters that was good is now too short, for a new account and for the public policy
            MvcResult weak = mvc.perform(post("/api/auth/register", Map.of("userId", "cfgtest1", "name", "n", "password", "Abcd!2345678", "passwordConfirm", "Abcd!2345678",
                    "agreeTerms", true, "agreePrivacy", true), null)).andReturn();
            assertEquals("BAD_PASSWORD", code(weak));
            JsonNode policy = json.readTree(mvc.perform(get("/api/config/public", null)).andReturn().getResponse().getContentAsString());
            assertEquals(14, policy.path("passwordPolicy").path("minLength").asInt());
        } finally {
            jdbc.update("UPDATE tb_config SET config_value = '8' WHERE config_key = 'PW_MIN_LENGTH'");
        }
        for (String[] bad : new String[][] {{"PW_MIN_LENGTH", "3"}, {"PW_MIN_LENGTH", "1e3"}, {"LOGIN_FAIL_LIMIT", "0"}, {"AUTO_APPROVE_USER", "yes"},
            {"PRIVACY_OFFICER_EMAIL", "x"}, {"TERMS_MSG_KEY", "NO_SUCH"}, {"MAX_TABS", "-1"}}) {
            assertEquals("BAD_VALUE", code(mvc.perform(post("/api/config/save", Map.of("key", bad[0], "value", bad[1]), admin)).andReturn()), bad[0] + "=" + bad[1]);
        }
    }

    @Test
    void theBatchJobsDoWhatTheySayAndNothingMore() throws Exception {
        MockHttpSession admin = admin();
        // an account that has not signed in for two years becomes dormant; the administrator who runs the job does not
        jdbc.update("INSERT INTO tb_users (user_id, password_hash, user_name, status, created_at, last_login_at) VALUES ('oldtimer1', 'x', 'Old', 'ACTIVE', ?, ?)",
                LocalDateTime.now().minusYears(3), LocalDateTime.now().minusYears(2));
        jdbc.update("UPDATE tb_users SET last_login_at = ? WHERE user_id = 'admin'", LocalDateTime.now().minusYears(2));
        try {
            JsonNode dormant = json.readTree(mvc.perform(post("/api/batch/run", Map.of("jobKey", "DORMANT_CHECK"), admin)).andReturn().getResponse().getContentAsString());
            assertEquals("SUCCESS", dormant.path("status").asString());
            assertEquals("DORMANT", jdbc.queryForObject("SELECT status FROM tb_users WHERE user_id = 'oldtimer1'", String.class));
            assertEquals("ACTIVE", jdbc.queryForObject("SELECT status FROM tb_users WHERE user_id = 'admin'", String.class), "the administrator who runs it stays");
        } finally {
            jdbc.update("DELETE FROM tb_users WHERE user_id = 'oldtimer1'");
            jdbc.update("UPDATE tb_users SET last_login_at = NULL WHERE user_id = 'admin'");
        }
        JsonNode backup = json.readTree(mvc.perform(post("/api/batch/run", Map.of("jobKey", "BACKUP"), admin)).andReturn().getResponse().getContentAsString());
        assertEquals("FAIL", backup.path("status").asString(), "the sample says it does not back up");
        assertEquals("NOT_FOUND", code(mvc.perform(post("/api/batch/run", Map.of("jobKey", "DROP"), admin)).andReturn()));
    }

    @Test
    void textsAreStoredAsTextAndAnAddressIsWebOnly() throws Exception {
        MockHttpSession admin = admin();
        assertEquals("BAD_VALUE", code(mvc.perform(post("/api/licenses/save", Map.of("libraryName", "x", "licenseType", "MIT", "homepageUrl", "javascript:alert(1)"), admin)).andReturn()));
        assertEquals("BAD_VALUE", code(mvc.perform(post("/api/licenses/save", Map.of("libraryName", "x", "licenseType", "MIT", "homepageUrl", "data:text/html,<script>"), admin)).andReturn()));
        assertEquals("TOO_LONG", code(mvc.perform(post("/api/licenses/save", Map.of("libraryName", "x".repeat(201), "licenseType", "MIT"), admin)).andReturn()));
        assertEquals("BAD_VALUE", code(mvc.perform(post("/api/apis/save", Map.of("apiId", "API_X_ONE", "group", "g", "name", "n", "url", "javascript:1", "isNew", true), admin)).andReturn()));
        // a dictionary text with markup is kept as the text it is (the screens escape it when they show it)
        assertEquals(200, mvc.perform(post("/api/dictionary/save", Map.of("key", "app.xss", "en", "<img src=x onerror=alert(1)>", "ko", "x", "isNew", true), admin)).andReturn().getResponse().getStatus());
        try {
            assertEquals("<img src=x onerror=alert(1)>", json.readTree(mvc.perform(get("/api/dictionary?lang=en", null)).andReturn().getResponse().getContentAsString()).path("app.xss").asString());
        } finally {
            jdbc.update("DELETE FROM tb_dictionaries WHERE dict_key = 'app.xss'");
        }
    }

    @Test
    void anInjectionInASearchIsJustText() throws Exception {
        MockHttpSession admin = admin();
        String odd = java.net.URLEncoder.encode("' OR '1'='1' --", java.nio.charset.StandardCharsets.UTF_8);
        for (String path : List.of("/api/accesslogs?userId=", "/api/apis?q=", "/api/sysmessages?key=", "/api/licenses?q=", "/api/batch/logs?jobKey=", "/api/privacy/logs?userId=")) {
            MvcResult r = mvc.perform(get(path + odd, admin)).andReturn();
            assertEquals(200, r.getResponse().getStatus(), path);
            JsonNode body = json.readTree(r.getResponse().getContentAsString());
            assertEquals(0, body.has("items") ? body.path("items").size() : body.size(), path + " finds nothing");
        }
        assertEquals("BAD_DATE", code(mvc.perform(get("/api/accesslogs?from=" + odd, admin)).andReturn()));
    }
}
