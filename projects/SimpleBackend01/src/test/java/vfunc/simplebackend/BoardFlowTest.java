// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.Map;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import tools.jackson.databind.JsonNode;
import tools.jackson.databind.ObjectMapper;

/** B3: what is stored is clean, who may read and change a post, and what a list never shows. */
@SpringBootTest(properties = "simplebackend.limits.auth-per-minute=100000")
@AutoConfigureMockMvc
class BoardFlowTest {

    @Autowired MockMvc mvc;
    @Autowired ObjectMapper json;

    private MockHttpServletRequestBuilder post(String path, Map<String, ?> body, MockHttpSession session) throws Exception {
        return MockMvcRequestBuilders.post(path).header("X-Requested-With", "vfunc")
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(body)).session(session);
    }

    private MockHttpServletRequestBuilder get(String path, MockHttpSession session) {
        return MockMvcRequestBuilders.get(path).header("X-Requested-With", "vfunc").session(session);
    }

    private MockHttpSession signIn(String id, String password) throws Exception {
        MvcResult r = mvc.perform(MockMvcRequestBuilders.post("/api/auth/login").header("X-Requested-With", "vfunc")
                .contentType(MediaType.APPLICATION_JSON).content(json.writeValueAsString(Map.of("userId", id, "password", password)))).andReturn();
        assertEquals(200, r.getResponse().getStatus());
        return (MockHttpSession) r.getRequest().getSession();
    }

    private JsonNode body(MvcResult r) throws Exception {
        return json.readTree(r.getResponse().getContentAsString());
    }

    @Test
    void whatIsStoredIsCleanAndAnAdministratorCannotSmuggleAScriptEither() throws Exception {
        String dirty = "<p onclick=\"x()\">hi</p><script>alert(1)</script><img src=x onerror=alert(2)><a href=\"javascript:alert(3)\">l</a>";
        for (String who : new String[] {"user", "admin"}) {
            MockHttpSession s = who.equals("user") ? signIn("user", "User!2345") : signIn("admin", "Admin!2345");
            String type = who.equals("user") ? "FREE" : "NOTICE";
            MvcResult saved = mvc.perform(post("/api/boards/save", Map.of("type", type, "title", "T " + who, "content", dirty), s)).andReturn();
            assertEquals(200, saved.getResponse().getStatus(), saved.getResponse().getContentAsString());
            long id = body(saved).path("id").asLong();
            String stored = body(mvc.perform(get("/api/boards/item?id=" + id, s)).andReturn()).path("content").asString().toLowerCase();
            assertFalse(stored.contains("script") || stored.contains("onclick") || stored.contains("onerror") || stored.contains("javascript:"), stored);
            assertTrue(stored.contains("<p>hi</p>"), stored);
        }
    }

    @Test
    void aQuestionIsPlainTextAndAListNeverShowsItsText() throws Exception {
        MockHttpSession user = signIn("user", "User!2345");
        MvcResult saved = mvc.perform(post("/api/boards/save", Map.of("type", "QNA", "title", "Secret?", "content", "<b>my private words</b>", "isSecret", true), user)).andReturn();
        long id = body(saved).path("id").asLong();
        MockHttpSession other = signIn("dev", "Dev!23456");
        String list = mvc.perform(get("/api/boards?type=QNA", other)).andReturn().getResponse().getContentAsString();
        assertTrue(list.contains("Secret?"), "the title is listed");
        assertFalse(list.contains("private words"), "the text is not");
        assertEquals(403, mvc.perform(get("/api/boards/item?id=" + id, other)).andReturn().getResponse().getStatus());
        // a search by a word of the secret text finds nothing: a question is searched by title only
        assertEquals(0, body(mvc.perform(get("/api/boards?type=QNA&keyword=words", other)).andReturn()).size());
        // the writer reads it back as written (the screen shows it as text)
        assertEquals("<b>my private words</b>", body(mvc.perform(get("/api/boards/item?id=" + id, user)).andReturn()).path("content").asString());
    }

    @Test
    void nobodyChangesOrDeletesWhatIsNotTheirs() throws Exception {
        MockHttpSession user = signIn("user", "User!2345");
        MockHttpSession dev = signIn("dev", "Dev!23456");
        long mine = body(mvc.perform(post("/api/boards/save", Map.of("type", "FREE", "title", "Mine", "content", "<p>x</p>"), user)).andReturn()).path("id").asLong();
        MvcResult edit = mvc.perform(post("/api/boards/save", Map.of("id", mine, "type", "FREE", "title", "Hijacked", "content", "<p>y</p>"), dev)).andReturn();
        assertEquals(403, edit.getResponse().getStatus());
        assertEquals(403, mvc.perform(post("/api/boards/delete", Map.of("ids", java.util.List.of(mine)), dev)).andReturn().getResponse().getStatus());
        // all or none: one post that may not be deleted keeps the others
        long devs = body(mvc.perform(post("/api/boards/save", Map.of("type", "FREE", "title", "Dev", "content", "<p>z</p>"), dev)).andReturn()).path("id").asLong();
        assertEquals(403, mvc.perform(post("/api/boards/delete", Map.of("ids", java.util.List.of(devs, mine)), dev)).andReturn().getResponse().getStatus());
        mvc.perform(get("/api/boards/item?id=" + devs, dev)).andExpect(status().isOk());
        // a kind does not change, a notice is not written by a user
        assertEquals(400, mvc.perform(post("/api/boards/save", Map.of("id", mine, "type", "QNA", "title", "t", "content", "c"), user)).andReturn().getResponse().getStatus());
        assertEquals(403, mvc.perform(post("/api/boards/save", Map.of("type", "NOTICE", "title", "t", "content", "c"), user)).andReturn().getResponse().getStatus());
        // odd ids are a 404, not a crash
        assertEquals(404, mvc.perform(get("/api/boards/item?id=abc", user)).andReturn().getResponse().getStatus());
        assertEquals(404, mvc.perform(get("/api/boards/item?id=999999", user)).andReturn().getResponse().getStatus());
    }

    @Test
    void searchTreatsTheWordAsTextAndTheTextSizeIsLimited() throws Exception {
        MockHttpSession user = signIn("user", "User!2345");
        MvcResult odd = mvc.perform(get("/api/boards?type=NOTICE&keyword=" + java.net.URLEncoder.encode("%' OR 1=1 --", java.nio.charset.StandardCharsets.UTF_8), user)).andReturn();
        assertEquals(200, odd.getResponse().getStatus());
        assertEquals(0, body(odd).size());
        mvc.perform(get("/api/boards?type=NOTICE&keyword=WELCOME", user)).andExpect(jsonPath("$[0].title").value("Welcome to SimpleFrontend01"));
        assertEquals(400, mvc.perform(get("/api/boards?type=NEWS", user)).andReturn().getResponse().getStatus());
        MvcResult huge = mvc.perform(post("/api/boards/save", Map.of("type", "FREE", "title", "Big", "content", "<p>" + "a".repeat(2_100_000) + "</p>"), user)).andReturn();
        assertEquals(400, huge.getResponse().getStatus());
    }
}
