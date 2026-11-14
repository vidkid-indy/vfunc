// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

import org.junit.jupiter.api.Test;
import org.springframework.boot.SpringApplication;
import org.springframework.context.ConfigurableApplicationContext;
import org.springframework.jdbc.core.JdbcTemplate;

/** The application refuses to start in an unsafe set-up (no secret, demo accounts outside the demo profile). */
class StartupChecksTest {

    private static final String SECRET = "0123456789abcdef0123456789abcdef-test-only";

    private static ConfigurableApplicationContext start(String... args) {
        return SpringApplication.run(SimpleBackendApplication.class, args);
    }

    private static Throwable rootOf(Throwable t) {
        while (t.getCause() != null) {
            t = t.getCause();
        }
        return t;
    }

    @Test
    void prodWithoutASecretDoesNotStart() {
        Exception e = assertThrows(Exception.class, () -> start("--spring.profiles.active=prod", "--server.port=0", "--spring.mail.host=localhost",
                "--spring.datasource.url=jdbc:h2:mem:nosecret;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
                "--spring.datasource.username=sa", "--spring.datasource.password="));
        assertTrue(rootOf(e).getMessage().contains("SIMPLEBACKEND_SECRET"), rootOf(e).getMessage());
    }

    @Test
    void aShortSecretDoesNotStart() {
        Exception e = assertThrows(Exception.class, () -> start("--spring.profiles.active=prod", "--server.port=0",
                "--simplebackend.secret=short", "--spring.mail.host=localhost",
                "--spring.datasource.url=jdbc:h2:mem:short;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
                "--spring.datasource.username=sa", "--spring.datasource.password="));
        assertTrue(rootOf(e).getMessage().contains("SIMPLEBACKEND_SECRET"));
    }

    @Test
    void prodStartsEmptyAndWithoutDemoAccounts() {
        try (ConfigurableApplicationContext ctx = start("--spring.profiles.active=prod", "--server.port=0",
                "--simplebackend.secret=" + SECRET, "--spring.mail.host=localhost",
                "--spring.datasource.url=jdbc:h2:mem:prodok;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
                "--spring.datasource.username=sa", "--spring.datasource.password=")) {
            JdbcTemplate jdbc = ctx.getBean(JdbcTemplate.class);
            assertEquals(0L, jdbc.queryForObject("SELECT COUNT(*) FROM tb_users", Long.class));
            assertEquals(0L, jdbc.queryForObject("SELECT COUNT(*) FROM tb_boards", Long.class));
            assertTrue(jdbc.queryForObject("SELECT COUNT(*) FROM tb_roles", Long.class) >= 3, "base data is loaded");
        }
    }

    @Test
    void demoAccountsOutsideTheDemoProfileStopTheStart() {
        String url = "--spring.datasource.url=jdbc:h2:mem:demoleft;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1";
        try (ConfigurableApplicationContext demo = start("--server.port=0", url,
                "--spring.datasource.username=sa", "--spring.datasource.password=")) {
            JdbcTemplate jdbc = demo.getBean(JdbcTemplate.class);
            assertEquals(3L, jdbc.queryForObject("SELECT COUNT(*) FROM tb_users", Long.class));
            String hash = jdbc.queryForObject("SELECT password_hash FROM tb_users WHERE user_id = 'admin'", String.class);
            assertTrue(hash.startsWith("$2"), "stored as a bcrypt hash, not plain");

            // The same database, now started as prod: the demo account is still there.
            Exception e = assertThrows(Exception.class, () -> start("--spring.profiles.active=prod", "--server.port=0",
                    "--simplebackend.secret=" + SECRET, "--spring.mail.host=localhost", url,
                    "--spring.datasource.username=sa", "--spring.datasource.password="));
            assertTrue(rootOf(e).getMessage().contains("demo account"), rootOf(e).getMessage());
        }
    }

    @Test
    void theDemoProfileListensOnLocalhostOnly() {
        Exception e = assertThrows(Exception.class, () -> start("--server.port=0", "--server.address=0.0.0.0",
                "--spring.datasource.url=jdbc:h2:mem:open;MODE=MySQL;DATABASE_TO_LOWER=TRUE;DB_CLOSE_DELAY=-1",
                "--spring.datasource.username=sa", "--spring.datasource.password="));
        assertTrue(rootOf(e).getMessage().contains("127.0.0.1"));
    }
}
