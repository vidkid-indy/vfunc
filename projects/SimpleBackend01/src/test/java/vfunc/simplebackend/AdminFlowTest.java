// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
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

/** B2: the rules of the administration that go beyond the mock server (the browser tests cover the rest). */
@SpringBootTest(properties = "simplebackend.limits.auth-per-minute=100000")
@AutoConfigureMockMvc
class AdminFlowTest {

    private static final String PASSWORD = "Abcd!2345";
    private static final AtomicInteger COUNTER = new AtomicInteger();

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired ObjectMapper json;

    private MockHttpServletRequestBuilder post(String path, Map<String, ?> body, MockHttpSession session) throws Exception {
        MockHttpServletRequestBuilder b = MockMvcRequestBuilders.post(path).header("X-Requested-With", "vfunc")
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        return session == null ? b : b.session(session);
    }

    private MockHttpServletRequestBuilder get(String path, MockHttpSession session) {
        return MockMvcRequestBuilders.get(path).header("X-Requested-With", "vfunc").session(session);
    }

    private MockHttpSession signIn(String id, String password) throws Exception {
        MvcResult r = mvc.perform(post("/api/auth/login", Map.of("userId", id, "password", password), null)).andReturn();
        assertEquals(200, r.getResponse().getStatus(), r.getResponse().getContentAsString());
        return (MockHttpSession) r.getRequest().getSession();
    }

    private String code(MvcResult r) throws Exception {
        String text = r.getResponse().getContentAsString();
        return text.isEmpty() ? "" : json.readTree(text).path("error").path("code").asString();
    }

    /** A new active administrator (so the tests may lock or demote one without touching the demo accounts). */
    private String newAdmin() throws Exception {
        String id = "adm" + COUNTER.incrementAndGet() + System.nanoTime() % 100000;
        jdbc.update("INSERT INTO tb_users (user_id, password_hash, user_name, status, email, created_at) VALUES (?, ?, ?, 'ACTIVE', NULL, NOW())",
                id, new org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder(4).encode(PASSWORD), "Adm " + id);
        jdbc.update("INSERT INTO tb_user_roles (user_id, role_id) VALUES (?, 'R_ADMIN')", id);
        return id;
    }

    @Test
    void nobodyLocksDemotesOrDeletesThemselves() throws Exception {
        // (The rule "one active administrator stays" sits behind this one: the actor is always an active administrator.)
        MockHttpSession me = signIn(newAdmin(), PASSWORD);
        String self = json.readTree(mvc.perform(get("/api/auth/me", me)).andReturn().getResponse().getContentAsString()).path("id").asString();
        assertEquals("SELF", code(mvc.perform(post("/api/users/status", Map.of("userIds", List.of(self), "status", "DORMANT"), me)).andReturn()));
        assertEquals("SELF", code(mvc.perform(post("/api/users/delete", Map.of("userIds", List.of(self)), me)).andReturn()));
        assertEquals("SELF", code(mvc.perform(post("/api/users/save", Map.of("userId", self, "name", "x", "roleIds", List.of("R_USER"), "status", "ACTIVE"), me)).andReturn()));
        assertEquals("SELF", code(mvc.perform(post("/api/users/save", Map.of("userId", self, "name", "x", "roleIds", List.of("R_ADMIN"), "status", "PENDING"), me)).andReturn()));
    }

    @Test
    void aChangedOrDeletedUserLosesTheirSessions() throws Exception {
        String victim = newAdmin();
        MockHttpSession theirs = signIn(victim, PASSWORD);
        mvc.perform(get("/api/auth/me", theirs)).andExpect(status().isOk());
        MockHttpSession admin = signIn("admin", "Admin!2345");
        assertEquals(200, mvc.perform(post("/api/users/save", Map.of("userId", victim, "name", "Victim", "roleIds", List.of("R_USER"), "status", "ACTIVE"), admin)).andReturn().getResponse().getStatus());
        mvc.perform(get("/api/auth/me", theirs)).andExpect(status().isUnauthorized());
        MockHttpSession second = signIn(victim, PASSWORD);
        assertEquals(200, mvc.perform(post("/api/users/delete", Map.of("userIds", List.of(victim)), admin)).andReturn().getResponse().getStatus());
        mvc.perform(get("/api/auth/me", second)).andExpect(status().isUnauthorized());
    }

    @Test
    void anAdministratorChangingThemselvesKeepsTheirOwnSession() throws Exception {
        MockHttpSession admin = signIn("admin", "Admin!2345");
        mvc.perform(post("/api/users/save", Map.of("userId", "admin", "name", "Ada Renamed", "roleIds", List.of("R_ADMIN"), "status", "ACTIVE", "email", "admin@example.test"), admin))
                .andExpect(status().isOk());
        mvc.perform(get("/api/auth/me", admin)).andExpect(jsonPath("$.name").value("Ada Renamed"));
        jdbc.update("UPDATE tb_users SET user_name = 'Ada Admin' WHERE user_id = 'admin'");
    }

    @Test
    void overlongTextsAreRefusedNotCrashed() throws Exception {
        MockHttpSession admin = signIn("admin", "Admin!2345");
        assertEquals("TOO_LONG", code(mvc.perform(post("/api/codes/groups/save", Map.of("groupId", "LONGONE", "name", "n".repeat(101), "isNew", true), admin)).andReturn()));
        assertEquals("TOO_LONG", code(mvc.perform(post("/api/roles/save", Map.of("roleId", "R_LONG", "name", "r", "description", "d".repeat(501), "isNew", true), admin)).andReturn()));
        assertEquals("TOO_LONG", code(mvc.perform(post("/api/menus/save", Map.of("menuId", "x".repeat(60), "type", "folder", "nameEn", "a", "nameKo", "b", "isNew", true), admin)).andReturn()));
        assertEquals("BAD_VALUE", code(mvc.perform(post("/api/users/save", Map.of("userId", "mailbad1", "password", PASSWORD, "name", "n", "email", "nope", "roleIds", List.of("R_USER"), "isNew", true), admin)).andReturn()));
    }

    @Test
    void searchIsCaseInsensitiveAndAnInjectionIsJustText() throws Exception {
        MockHttpSession admin = signIn("admin", "Admin!2345");
        mvc.perform(get("/api/users?name=UNA", admin)).andExpect(jsonPath("$[0].user_id").value("user"));
        MvcResult odd = mvc.perform(get("/api/users?userId=" + java.net.URLEncoder.encode("' OR '1'='1", java.nio.charset.StandardCharsets.UTF_8), admin)).andReturn();
        assertEquals(200, odd.getResponse().getStatus());
        assertEquals(0, json.readTree(odd.getResponse().getContentAsString()).size());
        mvc.perform(get("/api/codes/groups?q=user", admin)).andExpect(jsonPath("$[0].group_id").value("USER_STATUS"));
    }

    @Test
    void theUserListHasNoPasswordAndTheChangesLeaveAnAuditTrail() throws Exception {
        MockHttpSession admin = signIn("admin", "Admin!2345");
        String text = mvc.perform(get("/api/users", admin)).andReturn().getResponse().getContentAsString();
        assertFalse(text.toLowerCase().contains("password") || text.contains("$2"), "no hash in the list");
        long before = jdbc.queryForObject("SELECT COUNT(*) FROM tb_privacy_access_logs", Long.class);
        mvc.perform(post("/api/users/unlock", Map.of("userIds", List.of("dev")), admin)).andExpect(status().isOk());
        mvc.perform(post("/api/users/status", Map.of("userIds", List.of("dev"), "status", "ACTIVE"), admin)).andExpect(status().isOk());
        assertTrue(jdbc.queryForObject("SELECT COUNT(*) FROM tb_privacy_access_logs", Long.class) > before);
        assertTrue(jdbc.queryForObject("SELECT COUNT(*) FROM tb_access_logs WHERE action_type = 'USER_STATUS'", Long.class) >= 1);
    }

    @Test
    void theDashboardFollowsTheRole() throws Exception {
        JsonNode admin = json.readTree(mvc.perform(get("/api/dashboard/stats", signIn("admin", "Admin!2345"))).andReturn().getResponse().getContentAsString());
        JsonNode user = json.readTree(mvc.perform(get("/api/dashboard/stats", signIn("user", "User!2345"))).andReturn().getResponse().getContentAsString());
        JsonNode dev = json.readTree(mvc.perform(get("/api/dashboard/stats", signIn("dev", "Dev!23456"))).andReturn().getResponse().getContentAsString());
        assertTrue(!admin.path("users").isNull() && !admin.path("apis").isNull() && !admin.path("qnaWaiting").isNull());
        assertTrue(user.path("users").isNull() && user.path("apis").isNull() && user.path("qnaWaiting").isNull());
        assertTrue(!dev.path("apis").isNull() && dev.path("users").isNull());
        assertEquals(5, admin.path("apis").path("total").asInt());
    }
}
