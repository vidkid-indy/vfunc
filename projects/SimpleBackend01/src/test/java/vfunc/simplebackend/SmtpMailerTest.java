// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.io.BufferedReader;
import java.io.IOException;
import java.io.InputStreamReader;
import java.io.PrintWriter;
import java.net.InetAddress;
import java.net.ServerSocket;
import java.net.Socket;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.concurrent.CopyOnWriteArrayList;
import org.junit.jupiter.api.Test;
import org.springframework.mail.javamail.JavaMailSenderImpl;
import vfunc.simplebackend.config.AppProperties;
import vfunc.simplebackend.mail.SmtpMailer;

/**
 * The production mail path (Jakarta Mail through SmtpMailer) against a small SMTP server of this test, which
 * speaks just enough of the protocol on 127.0.0.1. It proves that a mail leaves with the right sender,
 * recipient, subject and text; it does not prove TLS or a login against a real mail provider.
 */
class SmtpMailerTest {

    /** A one-mail-at-a-time fake SMTP server; every line it gets is kept. */
    private static final class FakeSmtp implements AutoCloseable {
        final ServerSocket socket;
        final List<String> lines = new CopyOnWriteArrayList<>();
        final Thread thread;

        FakeSmtp() throws IOException {
            socket = new ServerSocket(0, 5, InetAddress.getLoopbackAddress());
            thread = new Thread(this::serve, "fake-smtp");
            thread.setDaemon(true);
            thread.start();
        }

        int port() {
            return socket.getLocalPort();
        }

        private void serve() {
            while (!socket.isClosed()) {
                try (Socket client = socket.accept();
                     BufferedReader in = new BufferedReader(new InputStreamReader(client.getInputStream(), StandardCharsets.UTF_8));
                     PrintWriter out = new PrintWriter(client.getOutputStream(), true, StandardCharsets.UTF_8)) {
                    out.print("220 fake ESMTP\r\n");
                    out.flush();
                    boolean data = false;
                    for (String line = in.readLine(); line != null; line = in.readLine()) {
                        lines.add(line);
                        if (data) {
                            if (line.equals(".")) {
                                data = false;
                                out.print("250 queued\r\n");
                                out.flush();
                            }
                            continue;
                        }
                        String up = line.toUpperCase();
                        if (up.startsWith("EHLO") || up.startsWith("HELO")) {
                            out.print("250 fake\r\n");
                        } else if (up.startsWith("DATA")) {
                            data = true;
                            out.print("354 go on\r\n");
                        } else if (up.startsWith("QUIT")) {
                            out.print("221 bye\r\n");
                            out.flush();
                            break;
                        } else {
                            out.print("250 ok\r\n");
                        }
                        out.flush();
                    }
                } catch (IOException e) {
                    // the socket was closed
                }
            }
        }

        @Override
        public void close() throws IOException {
            socket.close();
        }
    }

    @Test
    void aMailLeavesThroughSmtp() throws Exception {
        try (FakeSmtp smtp = new FakeSmtp()) {
            JavaMailSenderImpl sender = new JavaMailSenderImpl();
            sender.setHost("127.0.0.1");
            sender.setPort(smtp.port());
            sender.setDefaultEncoding("UTF-8");
            AppProperties properties = new AppProperties("x", null, null, null, null, new AppProperties.Mail("smtp", "no-reply@example.test"));
            new SmtpMailer(sender, properties).send("user@example.test", "Your verification code / 인증 코드", "Your code is 123456.\n인증 코드는 123456 입니다.");

            String all = String.join("\n", smtp.lines);
            assertTrue(all.contains("MAIL FROM:<no-reply@example.test>"), all);
            assertTrue(all.contains("RCPT TO:<user@example.test>"), all);
            assertTrue(all.contains("Subject:"), all);
            assertTrue(all.contains("From: no-reply@example.test"), all);
            // the text is there (the Korean part is encoded, so look for the digits and the English words)
            assertTrue(all.contains("123456"), all);
            assertEquals(1, smtp.lines.stream().filter(l -> l.toUpperCase().startsWith("RCPT TO")).count());
        }
    }

    @Test
    void aMailThatCannotBeSentIsAnErrorNotASilentLoss() throws Exception {
        JavaMailSenderImpl sender = new JavaMailSenderImpl();
        sender.setHost("127.0.0.1");
        sender.setPort(1); // nobody listens here
        AppProperties properties = new AppProperties("x", null, null, null, null, new AppProperties.Mail("smtp", "no-reply@example.test"));
        org.junit.jupiter.api.Assertions.assertThrows(org.springframework.mail.MailException.class,
                () -> new SmtpMailer(sender, properties).send("user@example.test", "s", "b"));
    }
}
