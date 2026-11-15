// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertNotEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.Map;
import java.util.concurrent.atomic.AtomicInteger;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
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
import vfunc.simplebackend.data.OtpMapper;

/** B1: sign in and out, lock, register, one-time codes, reset, my account, and the public calls. */
@SpringBootTest(properties = "simplebackend.limits.auth-per-minute=100000")
@AutoConfigureMockMvc
class AuthFlowTest {

    private static final String PASSWORD = "Abcd!2345";
    private static final AtomicInteger COUNTER = new AtomicInteger();

    @Autowired MockMvc mvc;
    @Autowired JdbcTemplate jdbc;
    @Autowired OtpMapper otps;
    @Autowired ObjectMapper json;

    // --- helpers ---------------------------------------------------------------------------------

    private MockHttpServletRequestBuilder post(String path, Map<String, ?> body, MockHttpSession session) throws Exception {
        MockHttpServletRequestBuilder b = MockMvcRequestBuilders.post(path)
                .header("X-Requested-With", "vfunc").contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body));
        return session == null ? b : b.session(session);
    }

    private MockHttpServletRequestBuilder get(String path, MockHttpSession session) {
        MockHttpServletRequestBuilder b = MockMvcRequestBuilders.get(path).header("X-Requested-With", "vfunc");
        return session == null ? b : b.session(session);
    }

    private JsonNode body(MvcResult result) throws Exception {
        return json.readTree(result.getResponse().getContentAsString());
    }

    private String errorCode(MvcResult result) throws Exception {
        return body(result).path("error").path("code").asString();
    }

    /** Registers an account with a new id and makes it active, with an e-mail. */
    private String newUser() throws Exception {
        String id = "t" + System.nanoTime() % 100000000L + COUNTER.incrementAndGet();
        id = id.substring(0, Math.min(16, id.length()));
        mvc.perform(post("/api/auth/register", Map.of("userId", id, "name", "Test " + id, "email", id + "@example.test",
                "password", PASSWORD, "passwordConfirm", PASSWORD, "agreeTerms", true, "agreePrivacy", true), null))
                .andExpect(status().isOk()).andExpect(jsonPath("$.status").value("PENDING"));
        jdbc.update("UPDATE tb_users SET status = 'ACTIVE' WHERE user_id = ?", id);
        return id;
    }

    private MockHttpSession signIn(String id, String password) throws Exception {
        MvcResult r = mvc.perform(post("/api/auth/login", Map.of("userId", id, "password", password), null)).andReturn();
        assertEquals(200, r.getResponse().getStatus(), r.getResponse().getContentAsString());
        return (MockHttpSession) r.getRequest().getSession();
    }

    private String lastCode(String userId) {
        String email = jdbc.queryForObject("SELECT email FROM tb_users WHERE user_id = ?", String.class, userId);
        List<Map<String, Object>> mails = otps.outboxFor(email);
        assertFalse(mails.isEmpty(), "no mail for " + email);
        Matcher m = Pattern.compile("Your code is (\\d{6})").matcher(String.valueOf(mails.get(0).get("body")));
        assertTrue(m.find());
        return m.group(1);
    }

    private String ticketFor(String userId) throws Exception {
        mvc.perform(post("/api/otp/send", Map.of("target", userId), null)).andExpect(status().isOk());
        MvcResult r = mvc.perform(post("/api/otp/verify", Map.of("target", userId, "code", lastCode(userId)), null)).andReturn();
        assertEquals(200, r.getResponse().getStatus());
        return body(r).path("ticket").asString();
    }

    // --- sign in ---------------------------------------------------------------------------------

    @Test
    void signingInGivesWhoYouAreAndNothingSecret() throws Exception {
        MvcResult r = mvc.perform(post("/api/auth/login", Map.of("userId", "user", "password", "User!2345"), null)).andReturn();
        assertEquals(200, r.getResponse().getStatus());
        String text = r.getResponse().getContentAsString();
        assertEquals("user", body(r).path("id").asString());
        assertEquals("R_USER", body(r).path("roles").get(0).asString());
        assertFalse(text.toLowerCase().contains("password") || text.contains("$2"), text);
        MockHttpSession session = (MockHttpSession) r.getRequest().getSession();
        mvc.perform(get("/api/auth/me", session)).andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Una User"));
        mvc.perform(post("/api/auth/logout", Map.of(), session)).andExpect(status().isNoContent());
        mvc.perform(get("/api/auth/me", session)).andExpect(status().isUnauthorized());
    }

    @Test
    void aSessionIdGivenBeforeSigningInIsNotKept() throws Exception {
        MockHttpSession before = new MockHttpSession();
        String oldId = before.getId();
        MvcResult r = mvc.perform(post("/api/auth/login", Map.of("userId", "dev", "password", "Dev!23456"), before)).andReturn();
        assertEquals(200, r.getResponse().getStatus());
        assertNotEquals(oldId, r.getRequest().getSession().getId(), "the session id must change at sign-in");
    }

    @Test
    void aWrongIdAndAWrongPasswordLookTheSame() throws Exception {
        String known = mvc.perform(post("/api/auth/login", Map.of("userId", "admin", "password", "nope"), null)).andReturn().getResponse().getContentAsString();
        String unknown = mvc.perform(post("/api/auth/login", Map.of("userId", "nobodyhere", "password", "nope"), null)).andReturn().getResponse().getContentAsString();
        assertEquals(known, unknown);
    }

    @Test
    void fiveWrongPasswordsLockTheAccountEvenForTheRightPassword() throws Exception {
        String id = newUser();
        for (int i = 0; i < 5; i++) {
            mvc.perform(post("/api/auth/login", Map.of("userId", id, "password", "wrong" + i), null)).andExpect(status().isUnauthorized());
        }
        MvcResult locked = mvc.perform(post("/api/auth/login", Map.of("userId", id, "password", PASSWORD), null)).andReturn();
        assertEquals(423, locked.getResponse().getStatus());
        assertEquals("LOCKED", errorCode(locked));
    }

    @Test
    void anIdThatDoesNotExistIsLockedTheSameWay() throws Exception {
        String ghost = "ghost" + COUNTER.incrementAndGet();
        for (int i = 0; i < 5; i++) {
            mvc.perform(post("/api/auth/login", Map.of("userId", ghost, "password", "wrong"), null)).andExpect(status().isUnauthorized());
        }
        assertEquals("LOCKED", errorCode(mvc.perform(post("/api/auth/login", Map.of("userId", ghost, "password", "wrong"), null)).andReturn()));
    }

    @Test
    void theIdIsCaseSensitive() throws Exception {
        assertEquals("BAD_LOGIN", errorCode(mvc.perform(post("/api/auth/login", Map.of("userId", "ADMIN", "password", "Admin!2345"), null)).andReturn()));
    }

    @Test
    void aPendingAccountIsToldItsStateOnlyWithTheRightPassword() throws Exception {
        String id = "pend" + COUNTER.incrementAndGet();
        mvc.perform(post("/api/auth/register", Map.of("userId", id, "name", "P", "password", PASSWORD, "passwordConfirm", PASSWORD,
                "agreeTerms", true, "agreePrivacy", true), null)).andExpect(status().isOk());
        assertEquals("BAD_LOGIN", errorCode(mvc.perform(post("/api/auth/login", Map.of("userId", id, "password", "wrongOne!1"), null)).andReturn()));
        MvcResult r = mvc.perform(post("/api/auth/login", Map.of("userId", id, "password", PASSWORD), null)).andReturn();
        assertEquals(403, r.getResponse().getStatus());
        assertEquals("PENDING", errorCode(r));
    }

    @Test
    void anOversizedPasswordIsRefusedWithoutHashing() throws Exception {
        long start = System.nanoTime();
        assertEquals("BAD_LOGIN", errorCode(mvc.perform(post("/api/auth/login", Map.of("userId", "admin", "password", "x".repeat(5000)), null)).andReturn()));
        assertTrue((System.nanoTime() - start) / 1_000_000 < 2000);
    }

    // --- register --------------------------------------------------------------------------------

    @Test
    void registerChecksInTheOrderOfTheScreen() throws Exception {
        Map<String, Object> ok = new java.util.HashMap<>(Map.of("userId", "regcheck1", "name", "R", "password", PASSWORD,
                "passwordConfirm", PASSWORD, "agreeTerms", true, "agreePrivacy", true));
        Map<String, Object> badId = new java.util.HashMap<>(ok);
        badId.put("userId", "a b");
        assertEquals("BAD_USER_ID", errorCode(mvc.perform(post("/api/auth/register", badId, null)).andReturn()));
        Map<String, Object> noName = new java.util.HashMap<>(ok);
        noName.put("name", " ");
        assertEquals("NAME_REQUIRED", errorCode(mvc.perform(post("/api/auth/register", noName, null)).andReturn()));
        Map<String, Object> noAgree = new java.util.HashMap<>(ok);
        noAgree.put("agreePrivacy", false);
        assertEquals("AGREE_REQUIRED", errorCode(mvc.perform(post("/api/auth/register", noAgree, null)).andReturn()));
        Map<String, Object> weak = new java.util.HashMap<>(ok);
        weak.put("password", "short");
        weak.put("passwordConfirm", "short");
        MvcResult w = mvc.perform(post("/api/auth/register", weak, null)).andReturn();
        assertEquals("BAD_PASSWORD", errorCode(w));
        assertTrue(body(w).path("error").path("message").asString().contains("length"));
        Map<String, Object> dup = new java.util.HashMap<>(ok);
        dup.put("userId", "admin");
        assertEquals("DUPLICATE_ID", errorCode(mvc.perform(post("/api/auth/register", dup, null)).andReturn()));
        Map<String, Object> mismatch = new java.util.HashMap<>(ok);
        mismatch.put("passwordConfirm", PASSWORD + "x");
        assertEquals("BAD_PASSWORD", errorCode(mvc.perform(post("/api/auth/register", mismatch, null)).andReturn()));
    }

    @Test
    void aNewAccountStoresAHashAndTheRoleUser() throws Exception {
        String id = newUser();
        String hash = jdbc.queryForObject("SELECT password_hash FROM tb_users WHERE user_id = ?", String.class, id);
        assertTrue(hash.startsWith("$2") && !hash.contains(PASSWORD));
        assertEquals("R_USER", jdbc.queryForObject("SELECT role_id FROM tb_user_roles WHERE user_id = ?", String.class, id));
        assertEquals(4, jdbc.queryForObject("SELECT COUNT(*) FROM tb_user_agreements WHERE user_id = ?", Integer.class, id));
    }

    // --- one-time codes, reset -------------------------------------------------------------------

    @Test
    void aLostPasswordIsResetWithACodeAndANewPasswordTheUserTypes() throws Exception {
        String id = newUser();
        MockHttpSession old = signIn(id, PASSWORD);
        String ticket = ticketFor(id);
        // A weak password is refused and the ticket is not spent.
        assertEquals("BAD_PASSWORD", errorCode(mvc.perform(post("/api/auth/reset-password",
                Map.of("userId", id, "ticket", ticket, "newPassword", "weak", "passwordConfirm", "weak"), null)).andReturn()));
        String fresh = "Brand!23456";
        mvc.perform(post("/api/auth/reset-password", Map.of("userId", id, "ticket", ticket, "newPassword", fresh, "passwordConfirm", fresh), null))
                .andExpect(status().isOk()).andExpect(jsonPath("$.ok").value(true));
        // The ticket works once.
        assertEquals("BAD_TICKET", errorCode(mvc.perform(post("/api/auth/reset-password",
                Map.of("userId", id, "ticket", ticket, "newPassword", fresh, "passwordConfirm", fresh), null)).andReturn()));
        // The old session of the account ended, the old password is gone, the new one signs in.
        mvc.perform(get("/api/auth/me", old)).andExpect(status().isUnauthorized());
        assertEquals("BAD_LOGIN", errorCode(mvc.perform(post("/api/auth/login", Map.of("userId", id, "password", PASSWORD), null)).andReturn()));
        signIn(id, fresh);
    }

    @Test
    void aTicketOfAnotherUserDoesNotWork() throws Exception {
        String a = newUser();
        String b = newUser();
        String ticket = ticketFor(a);
        assertEquals("BAD_TICKET", errorCode(mvc.perform(post("/api/auth/reset-password",
                Map.of("userId", b, "ticket", ticket, "newPassword", "Brand!23456", "passwordConfirm", "Brand!23456"), null)).andReturn()));
        assertEquals("BAD_TICKET", errorCode(mvc.perform(post("/api/auth/reset-password",
                Map.of("userId", a, "ticket", "forged", "newPassword", "Brand!23456", "passwordConfirm", "Brand!23456"), null)).andReturn()));
    }

    @Test
    void theCodeIsNeverInTheAnswerAndOnlyItsHashIsStored() throws Exception {
        String id = newUser();
        MvcResult r = mvc.perform(post("/api/otp/send", Map.of("target", id), null)).andReturn();
        String text = r.getResponse().getContentAsString();
        String code = lastCode(id);
        assertFalse(text.contains(code), text);
        assertEquals(180, body(r).path("expiresIn").asInt());
        String stored = jdbc.queryForObject("SELECT code_hash FROM tb_otp WHERE target = ?", String.class, id);
        assertFalse(stored.contains(code));
    }

    @Test
    void sendingForAnIdThatDoesNotExistLooksTheSameAndSendsNothing() throws Exception {
        String real = mvc.perform(post("/api/otp/send", Map.of("target", newUser()), null)).andReturn().getResponse().getContentAsString();
        String ghost = mvc.perform(post("/api/otp/send", Map.of("target", "nosuchuser9"), null)).andReturn().getResponse().getContentAsString();
        assertEquals(real, ghost);
        assertEquals(0, jdbc.queryForObject("SELECT COUNT(*) FROM tb_otp WHERE target = 'nosuchuser9'", Integer.class));
        assertEquals("OTP_EXPIRED", errorCode(mvc.perform(post("/api/otp/verify", Map.of("target", "nosuchuser9", "code", "123456"), null)).andReturn()));
    }

    @Test
    void aWrongCodeIsRefusedAndSixTriesBurnTheCode() throws Exception {
        String id = newUser();
        mvc.perform(post("/api/otp/send", Map.of("target", id), null)).andExpect(status().isOk());
        String right = lastCode(id);
        String wrong = right.equals("000000") ? "111111" : "000000";
        for (int i = 0; i < 5; i++) {
            assertEquals("OTP_WRONG", errorCode(mvc.perform(post("/api/otp/verify", Map.of("target", id, "code", wrong), null)).andReturn()));
        }
        // The sixth try is refused even with the right code, and the code is gone.
        assertEquals("OTP_TOO_MANY", errorCode(mvc.perform(post("/api/otp/verify", Map.of("target", id, "code", right), null)).andReturn()));
        assertEquals("OTP_EXPIRED", errorCode(mvc.perform(post("/api/otp/verify", Map.of("target", id, "code", right), null)).andReturn()));
    }

    // --- my account ------------------------------------------------------------------------------

    @Test
    void myAccountChangesTheNameAndEmailAndNeedsACodeForAPassword() throws Exception {
        String id = newUser();
        MockHttpSession session = signIn(id, PASSWORD);
        MockHttpSession other = signIn(id, PASSWORD);
        assertEquals("NAME_REQUIRED", errorCode(mvc.perform(post("/api/me/save", Map.of("name", " "), session)).andReturn()));
        assertEquals("BAD_VALUE", errorCode(mvc.perform(post("/api/me/save", Map.of("name", "X", "email", "not-an-address"), session)).andReturn()));
        mvc.perform(post("/api/me/save", Map.of("name", "Renamed", "email", "re@example.test"), session))
                .andExpect(status().isOk()).andExpect(jsonPath("$.name").value("Renamed"));
        mvc.perform(get("/api/auth/me", session)).andExpect(jsonPath("$.name").value("Renamed")).andExpect(jsonPath("$.email").value("re@example.test"));

        String next = "Brand!23456";
        Map<String, Object> change = new java.util.HashMap<>(Map.of("name", "Renamed", "currentPassword", "wrong", "newPassword", next, "passwordConfirm", next));
        assertEquals("WRONG_PASSWORD", errorCode(mvc.perform(post("/api/me/save", change, session)).andReturn()));
        change.put("currentPassword", PASSWORD);
        assertEquals("BAD_TICKET", errorCode(mvc.perform(post("/api/me/save", change, session)).andReturn()));
        change.put("ticket", "forged");
        assertEquals("BAD_TICKET", errorCode(mvc.perform(post("/api/me/save", change, session)).andReturn()));
        change.put("ticket", ticketFor(id));
        mvc.perform(post("/api/me/save", change, session)).andExpect(status().isOk());
        // The session that changed it stays; the other session of the account ended.
        mvc.perform(get("/api/auth/me", session)).andExpect(status().isOk());
        mvc.perform(get("/api/auth/me", other)).andExpect(status().isUnauthorized());
        assertEquals("BAD_LOGIN", errorCode(mvc.perform(post("/api/auth/login", Map.of("userId", id, "password", PASSWORD), null)).andReturn()));
        signIn(id, next);
    }

    @Test
    void myAccountIsOnlyMine() throws Exception {
        // The user id and the roles are not in the call: a body that names them changes nothing.
        String id = newUser();
        MockHttpSession session = signIn(id, PASSWORD);
        mvc.perform(post("/api/me/save", Map.of("name", "Me", "userId", "admin", "roles", List.of("R_ADMIN")), session)).andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id)).andExpect(jsonPath("$.roles[0]").value("R_USER"));
        assertEquals("Una User", jdbc.queryForObject("SELECT user_name FROM tb_users WHERE user_id = 'user'", String.class));
    }

    // --- public and signed-in reads --------------------------------------------------------------

    @Test
    void thePublicCallsNeedNoSignIn() throws Exception {
        mvc.perform(get("/api/config/public", null)).andExpect(status().isOk())
                .andExpect(jsonPath("$.passwordPolicy.minLength").value(8)).andExpect(jsonPath("$.termsKey").value("MSG_TERMS"));
        mvc.perform(get("/api/dictionary?lang=ko", null)).andExpect(status().isOk()).andExpect(jsonPath("$['menu.home']").value("홈"));
        mvc.perform(get("/api/sysmessages/active?key=MSG_TERMS&lang=ko", null)).andExpect(jsonPath("$.title").value("이용약관"));
        mvc.perform(get("/api/licenses/public", null)).andExpect(jsonPath("$.length()").value(4));
        mvc.perform(get("/api/boards/latest?type=NOTICE&limit=20", null)).andExpect(jsonPath("$[?(@.title == 'Planned maintenance')]").exists());
        mvc.perform(get("/api/boards/latest?type=QNA", null)).andExpect(jsonPath("$.length()").value(0));
        mvc.perform(get("/api/boards/latest?type=FREE", null)).andExpect(status().isUnauthorized()); // the free board is for the members
        mvc.perform(get("/api/boards/latest?type=FAQ&limit=abc", null)).andExpect(status().isOk());
    }

    @Test
    void theMenuFollowsTheRoles() throws Exception {
        MockHttpSession user = signIn("user", "User!2345");
        MockHttpSession admin = signIn("admin", "Admin!2345");
        String userMenu = mvc.perform(get("/api/menus/mine", user)).andReturn().getResponse().getContentAsString();
        String adminMenu = mvc.perform(get("/api/menus/mine", admin)).andReturn().getResponse().getContentAsString();
        assertTrue(userMenu.contains("notice") && !userMenu.contains("\"admin\""), userMenu);
        assertTrue(adminMenu.contains("\"admin\"") && adminMenu.contains("dbmigration"), adminMenu);
    }

    @Test
    void popupsAndPageViews() throws Exception {
        MockHttpSession user = signIn("user", "User!2345");
        mvc.perform(get("/api/boards/popups", user)).andExpect(jsonPath("$[0].title").value("Welcome to SimpleFrontend01"));
        mvc.perform(post("/api/logs/visit", Map.of("menuId", "dashboard"), user)).andExpect(status().isOk());
        assertEquals(404, mvc.perform(post("/api/logs/visit", Map.of("menuId", "nope"), user)).andReturn().getResponse().getStatus());
        mvc.perform(get("/api/config", user)).andExpect(status().isForbidden());
    }
}
