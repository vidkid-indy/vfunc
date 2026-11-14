// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend;

import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;

/** Requests per client address and one-time codes per target are limited. */
@SpringBootTest(properties = {"simplebackend.limits.auth-per-minute=5", "simplebackend.limits.otp-per-10-minutes=2"})
@AutoConfigureMockMvc
class RateLimitTest {

    @Autowired
    MockMvc mvc;

    private org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder post(String path, String json) {
        return MockMvcRequestBuilders.post(path).header("X-Requested-With", "vfunc")
                .contentType(MediaType.APPLICATION_JSON).content(json);
    }

    @Test
    void signInsOfOneAddressAreLimited() throws Exception {
        for (int i = 0; i < 5; i++) {
            mvc.perform(post("/api/auth/login", "{\"userId\":\"limit1\",\"password\":\"x\"}")).andExpect(status().isUnauthorized());
        }
        mvc.perform(post("/api/auth/login", "{\"userId\":\"limit1\",\"password\":\"x\"}"))
                .andExpect(status().isTooManyRequests()).andExpect(jsonPath("$.error.code").value("TOO_MANY_REQUESTS"));
    }
}
