// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.mail;

import org.springframework.boot.autoconfigure.condition.ConditionalOnProperty;
import org.springframework.mail.SimpleMailMessage;
import org.springframework.mail.javamail.JavaMailSender;
import org.springframework.stereotype.Component;
import vfunc.simplebackend.config.AppProperties;

/** Production mail through SMTP (spring.mail.host, spring.mail.username, spring.mail.password from the environment). */
@Component
@ConditionalOnProperty(name = "simplebackend.mail.mode", havingValue = "smtp", matchIfMissing = true)
public class SmtpMailer implements Mailer {

    private final JavaMailSender sender;
    private final String from;

    public SmtpMailer(JavaMailSender sender, AppProperties properties) {
        this.sender = sender;
        this.from = properties.mail().from();
    }

    @Override
    public void send(String to, String subject, String body) {
        SimpleMailMessage message = new SimpleMailMessage();
        message.setFrom(from);
        message.setTo(to);
        message.setSubject(subject);
        message.setText(body);
        sender.send(message);
    }
}
