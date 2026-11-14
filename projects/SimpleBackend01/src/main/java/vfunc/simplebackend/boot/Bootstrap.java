// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.boot;

import java.util.List;
import javax.sql.DataSource;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.InitializingBean;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;
import org.springframework.core.io.ClassPathResource;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.jdbc.datasource.init.ResourceDatabasePopulator;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import vfunc.simplebackend.config.AppProperties;

/**
 * Runs before anything serves a request (a bean that others depend on), and stops the start when the
 * set-up is unsafe:
 * <ul>
 *   <li>outside the demo profile the secret has to be set and at least 32 characters (there is no default);</li>
 *   <li>outside the demo profile a demo account with its public demo password must not exist;</li>
 *   <li>outside the demo profile mail must not go to the demo outbox, and the e2e helpers must not run;</li>
 *   <li>the demo profile must not run on an address others can reach.</li>
 * </ul>
 * Then it creates the tables, fills an empty database with the base data and, in the demo profile only,
 * the sample data and the three demo accounts. Running it twice changes nothing.
 */
@Component("bootstrap")
public class Bootstrap implements InitializingBean {

    private static final Logger log = LoggerFactory.getLogger(Bootstrap.class);

    private final DataSource dataSource;
    private final JdbcTemplate jdbc;
    private final PasswordEncoder encoder;
    private final AppProperties properties;
    private final Environment environment;

    public Bootstrap(DataSource dataSource, JdbcTemplate jdbc, PasswordEncoder encoder,
                     AppProperties properties, Environment environment) {
        this.dataSource = dataSource;
        this.jdbc = jdbc;
        this.encoder = encoder;
        this.properties = properties;
        this.environment = environment;
    }

    private boolean demo() {
        return environment.acceptsProfiles(Profiles.of("demo"));
    }

    @Override
    public void afterPropertiesSet() {
        boolean demo = demo();
        if (demo) {
            String address = environment.getProperty("server.address", "");
            if (!address.equals("127.0.0.1") && !address.equals("::1") && !address.equals("localhost")) {
                throw new IllegalStateException("The demo profile has public demo passwords and must listen on 127.0.0.1 only. "
                        + "Use SPRING_PROFILES_ACTIVE=prod for a real server.");
            }
        } else {
            String secret = properties.secret();
            if (secret == null || secret.length() < 32) {
                throw new IllegalStateException("SIMPLEBACKEND_SECRET is missing or shorter than 32 characters.");
            }
            if ("outbox".equals(properties.mail().mode())) {
                throw new IllegalStateException("simplebackend.mail.mode=outbox keeps mail in a table and the log: "
                        + "it is for the demo profile only. Use smtp.");
            }
            if (environment.acceptsProfiles(Profiles.of("e2e"))) {
                throw new IllegalStateException("The e2e profile (test helpers) runs together with the demo profile only.");
            }
        }

        seed();
        if (!demo) {
            for (String id : DemoAccounts.demoUsersStillThere(jdbc, encoder)) {
                throw new IllegalStateException("The demo account '" + id + "' exists with its public demo password. "
                        + "Delete it or change its password before starting outside the demo profile.");
            }
        }
    }

    /** Creates the tables and fills an empty database (base data; sample data and accounts in the demo profile). */
    private void seed() {
        run("schema.sql");
        if (count("SELECT COUNT(*) FROM tb_roles") == 0) {
            run("data-base.sql");
        }
        if (demo() && count("SELECT COUNT(*) FROM tb_users") == 0) {
            run("data-demo.sql");
            DemoAccounts.create(jdbc, encoder);
            log.warn("Demo profile: the demo accounts admin, user and dev exist with public passwords (see the README).");
        }
    }

    /** For the e2e profile: empties every table and fills it again, as at the first start. */
    public void reseed() {
        if (!demo() || !environment.acceptsProfiles(Profiles.of("e2e"))) {
            throw new IllegalStateException("reseed is for the demo and e2e profiles only");
        }
        jdbc.execute("SET REFERENTIAL_INTEGRITY FALSE");
        try {
            List<String> tables = jdbc.queryForList(
                    "SELECT TABLE_NAME FROM INFORMATION_SCHEMA.TABLES WHERE TABLE_SCHEMA = SCHEMA() AND TABLE_TYPE = 'BASE TABLE'",
                    String.class);
            for (String table : tables) {
                if (table.matches("[A-Za-z0-9_]+")) {
                    jdbc.execute("TRUNCATE TABLE " + table + " RESTART IDENTITY"); // ids start at 1 again, as in a new database
                }
            }
        } finally {
            jdbc.execute("SET REFERENTIAL_INTEGRITY TRUE");
        }
        seed();
    }

    private void run(String script) {
        ResourceDatabasePopulator populator = new ResourceDatabasePopulator(new ClassPathResource(script));
        populator.setSqlScriptEncoding("UTF-8");
        populator.execute(dataSource);
    }

    private long count(String sql) {
        Long n = jdbc.queryForObject(sql, Long.class);
        return n == null ? 0 : n;
    }

    /** For tests: the ids of the demo accounts. */
    public static List<String> demoUserIds() {
        return DemoAccounts.IDS;
    }
}
