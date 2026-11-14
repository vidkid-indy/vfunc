// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

/** CSRF defence of the cookie session, the headers, and which files are served at all. */
@SpringBootTest(properties = "simplebackend.limits.auth-per-minute=100000")
@AutoConfigureMockMvc
class GuardTest {

    @Autowired
    MockMvc mvc;

    private org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder login() {
        return MockMvcRequestBuilders.post("/api/auth/login").contentType(MediaType.APPLICATION_JSON).content("{}");
    }

    @Test
    void aChangeWithoutTheHeaderIsRefused() throws Exception {
        mvc.perform(login()).andExpect(status().isForbidden()).andExpect(jsonPath("$.error.code").value("FORBIDDEN_ORIGIN"));
    }

    @Test
    void aChangeThatIsNotJsonIsRefused() throws Exception {
        mvc.perform(MockMvcRequestBuilders.post("/api/auth/login").header("X-Requested-With", "vfunc")
                .contentType(MediaType.APPLICATION_FORM_URLENCODED).content("a=b"))
                .andExpect(status().isForbidden());
    }

    @Test
    void aCrossSiteChangeIsRefused() throws Exception {
        mvc.perform(login().header("X-Requested-With", "vfunc").header("Origin", "https://evil.example"))
                .andExpect(status().isForbidden());
        mvc.perform(login().header("X-Requested-With", "vfunc").header("Sec-Fetch-Site", "cross-site"))
                .andExpect(status().isForbidden());
    }

    @Test
    void aChangeFromOurOwnPageGetsThrough() throws Exception {
        mvc.perform(login().header("X-Requested-With", "vfunc").header("Origin", "http://localhost")
                .header("Host", "localhost").header("Sec-Fetch-Site", "same-origin"))
                .andExpect(result -> {
                    // Past the guard: the login itself answers (wrong, or locked after other tests tried an empty login).
                    int code = result.getResponse().getStatus();
                    org.junit.jupiter.api.Assertions.assertTrue(code == 401 || code == 423, "status " + code);
                });
    }

    @Test
    void theHeadersAreSet() throws Exception {
        mvc.perform(MockMvcRequestBuilders.get("/api/auth/me"))
                .andExpect(header().string("X-Content-Type-Options", "nosniff"))
                .andExpect(header().string("X-Frame-Options", "DENY"))
                .andExpect(header().exists("Content-Security-Policy"))
                .andExpect(header().string("Referrer-Policy", "no-referrer"))
                .andExpect(header().string("Cache-Control", "no-cache, no-store, max-age=0, must-revalidate"));
    }

    @Test
    void onlyTheFilesOfThePageAreServed() throws Exception {
        mvc.perform(MockMvcRequestBuilders.get("/projects/SimpleFrontend01/index.html")).andExpect(status().isOk());
        mvc.perform(MockMvcRequestBuilders.get("/projects/SimpleFrontend01/js/main.js")).andExpect(status().isOk());
        mvc.perform(MockMvcRequestBuilders.get("/layer1/dist/vfunc.js")).andExpect(status().isOk());
        mvc.perform(MockMvcRequestBuilders.get("/")).andExpect(status().is3xxRedirection());
        mvc.perform(MockMvcRequestBuilders.get("/projects/SimpleFrontend01/")).andExpect(status().isOk());
        for (String path : new String[] {
            "/internal/CLAUDE.md", "/CLAUDE.md", "/.git/config", "/package.json",
            "/projects/SimpleFrontend01/README.md", "/projects/SimpleFrontend01/test/e2e/checks.mjs",
            "/projects/SimpleBackend01/build.gradle", "/layer1/src/vfunc.js", "/layer3/catalog.json",
            "/h2-console", "/actuator/env"}) {
            mvc.perform(MockMvcRequestBuilders.get(path)).andExpect(status().isNotFound());
        }
        // Path tricks never reach a file: the firewall or the allow-list refuses them (400 or 404).
        for (String path : new String[] {
            "/projects/SimpleFrontend01/js/../../SimpleBackend01/build.gradle",
            "/projects/SimpleFrontend01/js/%2e%2e/%2e%2e/SimpleBackend01/build.gradle",
            "/projects/SimpleFrontend01/js/..%5c..%5cSimpleBackend01/build.gradle"}) {
            mvc.perform(MockMvcRequestBuilders.get(path)).andExpect(status().is4xxClientError());
        }
    }

    @Test
    void aHugeBodyIsRefusedBeforeItIsRead() throws Exception {
        byte[] big = new byte[9 * 1024 * 1024];
        java.util.Arrays.fill(big, (byte) 'a');
        mvc.perform(login().header("X-Requested-With", "vfunc").content(big))
                .andExpect(status().isContentTooLarge());
    }

    @Test
    void aBrokenOrOddBodyIsA400NotACrash() throws Exception {
        for (String body : new String[] {"{", "[]", "\"text\"", "null", "{\"userId\":{\"a\":[1,2]},\"password\":[1]}"}) {
            int code = mvc.perform(login().header("X-Requested-With", "vfunc").content(body)).andReturn().getResponse().getStatus();
            org.junit.jupiter.api.Assertions.assertTrue(code == 400 || code == 401 || code == 423, "status " + code + " for " + body);
        }
    }

    @Test
    void onlyGetReadsFiles() throws Exception {
        mvc.perform(MockMvcRequestBuilders.post("/projects/SimpleFrontend01/index.html")).andExpect(status().isNotFound());
    }
}
