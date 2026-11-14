// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.mail;

import java.time.LocalDateTime;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.stereotype.Component;
import vfunc.simplebackend.data.OtpMapper;

/**
 * The "sent mail box" of the demo and test profiles: mail goes into tb_mail_outbox and into the log,
 * where a person trying the sample reads the one-time code. Bootstrap refuses this mode in production.
 */
@Component
@ConditionalOnProperty(name = "simplebackend.mail.mode", havingValue = "outbox")
public class OutboxMailer implements Mailer {

    private static final Logger log = LoggerFactory.getLogger(OutboxMailer.class);

    private final OtpMapper mapper;

    public OutboxMailer(OtpMapper mapper) {
        this.mapper = mapper;
    }

    @Override
    public void send(String to, String subject, String body) {
        mapper.outbox(to, subject, body, LocalDateTime.now());
        log.warn("MAIL (demo outbox) to={} subject={} body={}", to, subject, body);
    }
}
