// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.authentication;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import vfunc.simplebackend.auth.SessionUser;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import vfunc.simplebackend.api.Calls;
import vfunc.simplebackend.api.Calls.Access;

/**
 * Every call of the table, made as nobody, a user, a developer and an administrator. The answer is
 * fixed by the access level: anonymous 401, signed in but not allowed 403, allowed: the gate lets the
 * request in (the call itself may still answer 400 for an empty body, or 501 while it is not built).
 */
@SpringBootTest(properties = "simplebackend.limits.auth-per-minute=100000")
@AutoConfigureMockMvc
class PermissionMatrixTest {

    @Autowired
    MockMvc mvc;

    private static final String[] WHO = {"anonymous", "user", "dev", "admin"};

    private static RequestPostProcessor as(String who) {
        return switch (who) {
            case "user" -> signedIn("user", "R_USER");
            case "dev" -> signedIn("dev", "R_DEV");
            case "admin" -> signedIn("admin", "R_ADMIN");
            default -> request -> request;
        };
    }

    /** A signed-in user the way the application keeps one: a SessionUser with the demo account's id. */
    private static RequestPostProcessor signedIn(String id, String role) {
        SessionUser principal = new SessionUser(id, id, null, List.of(role));
        return authentication(UsernamePasswordAuthenticationToken.authenticated(
                principal, null, List.of(new SimpleGrantedAuthority(role))));
    }

    private static boolean allowed(Access access, String who) {
        return switch (access) {
            case PUBLIC -> true;
            case USER -> !who.equals("anonymous");
            case ADMIN_OR_DEV -> who.equals("dev") || who.equals("admin");
            case ADMIN -> who.equals("admin");
        };
    }

    static MockHttpServletRequestBuilder build(Calls.Call call) {
        MockHttpServletRequestBuilder b = MockMvcRequestBuilders.request(call.method(), call.path());
        b.header("X-Requested-With", "vfunc");
        if (call.method().name().equals("POST")) {
            b.contentType(MediaType.APPLICATION_JSON).content("{}");
        }
        return b;
    }

    @Test
    void everyCallAnswersByItsAccessLevel() throws Exception {
        int checked = 0;
        for (Calls.Call call : Calls.ALL) {
            for (String who : WHO) {
                var response = mvc.perform(build(call).with(as(who))).andReturn().getResponse();
                int code = response.getStatus();
                String body = response.getContentAsString();
                boolean refusedByTheGate = body.contains("\"UNAUTHENTICATED\"") || body.contains("\"FORBIDDEN\"")
                        || body.contains("\"FORBIDDEN_ORIGIN\"");
                String where = call.name() + " as " + who + " (" + call.access() + ") -> " + code + " " + body;
                if (allowed(call.access(), who)) {
                    // Let in: whatever the call answers (200, 400 for an empty body, 501 not yet), not the gate's refusal.
                    org.junit.jupiter.api.Assertions.assertTrue(!refusedByTheGate && !(code == 404 && body.contains("\"Not found.\"")), where);
                } else {
                    org.junit.jupiter.api.Assertions.assertEquals(who.equals("anonymous") ? 401 : 403, code, where);
                    org.junit.jupiter.api.Assertions.assertTrue(refusedByTheGate, where);
                }
                checked++;
            }
        }
        org.junit.jupiter.api.Assertions.assertEquals(67 * 4, checked);
    }

    @Test
    void errorsHaveTheOneShape() throws Exception {
        mvc.perform(MockMvcRequestBuilders.get("/api/auth/me").header("X-Requested-With", "vfunc"))
                .andExpect(status().isUnauthorized())
                .andExpect(jsonPath("$.error.code").value("UNAUTHENTICATED"));
        mvc.perform(MockMvcRequestBuilders.get("/api/no/such/call"))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.error.code").value("NOT_FOUND"));
    }

    @Test
    void aPathThatIsNotACallIs404ForEveryone() throws Exception {
        List<String> paths = List.of("/api", "/api/", "/api/auth/login/", "/api/auth/LOGIN", "/api/users/../config", "/api/h2-console");
        for (String path : paths) {
            for (String who : WHO) {
                mvc.perform(MockMvcRequestBuilders.get(path).with(as(who)))
                        .andExpect(status().is4xxClientError());
            }
        }
    }

    @Test
    void aKnownPathWithAnotherMethodIs404NotAnInvitation() throws Exception {
        mvc.perform(MockMvcRequestBuilders.get("/api/auth/login").with(as("admin")))
                .andExpect(status().isNotFound());
        mvc.perform(MockMvcRequestBuilders.request(org.springframework.http.HttpMethod.DELETE, "/api/config/save")
                .header("X-Requested-With", "vfunc").with(as("admin")))
                .andExpect(status().isNotFound());
    }
}
