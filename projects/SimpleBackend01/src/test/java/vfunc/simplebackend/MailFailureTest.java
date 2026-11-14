// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.doThrow;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.http.MediaType;
import org.springframework.mail.MailSendException;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.MockMvcRequestBuilders;
import vfunc.simplebackend.mail.Mailer;

/** A mail server that is down must not tell who has an account: the answer of otp.send stays the same. */
@SpringBootTest(properties = "simplebackend.limits.auth-per-minute=100000")
@AutoConfigureMockMvc
class MailFailureTest {

    @Autowired MockMvc mvc;
    @MockitoBean Mailer mailer;

    private String send(String target) throws Exception {
        var r = mvc.perform(MockMvcRequestBuilders.post("/api/otp/send").header("X-Requested-With", "vfunc")
                .contentType(MediaType.APPLICATION_JSON).content("{\"target\":\"" + target + "\"}")).andReturn().getResponse();
        assertEquals(200, r.getStatus(), r.getContentAsString());
        return r.getContentAsString();
    }

    @Test
    void theAnswerIsTheSameWhenTheMailFails() throws Exception {
        doThrow(new MailSendException("down")).when(mailer).send(anyString(), anyString(), anyString());
        assertEquals(send("nosuchuser7"), send("user"));
    }
}
