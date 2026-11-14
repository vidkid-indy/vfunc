// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.boot;

import java.util.ArrayList;
import java.util.List;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.security.crypto.password.PasswordEncoder;

/**
 * The three demo accounts of the sample (the same as the mock server of SimpleFrontend01). Their
 * passwords are public, so they are made only in the demo profile, hashed with bcrypt when they are
 * made, and Bootstrap refuses to start another profile while one of them still exists.
 */
final class DemoAccounts {

    static final List<String> IDS = List.of("admin", "user", "dev");

    /** user id, demo password, name, e-mail, role. */
    private static final String[][] ACCOUNTS = {
        {"admin", "Admin!2345", "Ada Admin", "admin@example.test", "R_ADMIN"},
        {"user", "User!2345", "Una User", "user@example.test", "R_USER"},
        {"dev", "Dev!23456", "Dev Developer", "dev@example.test", "R_DEV"}
    };

    private DemoAccounts() {
    }

    static void create(JdbcTemplate jdbc, PasswordEncoder encoder) {
        for (String[] a : ACCOUNTS) {
            jdbc.update("INSERT INTO tb_users (user_id, password_hash, user_name, status, email, created_at) "
                    + "VALUES (?, ?, ?, 'ACTIVE', ?, NOW())", a[0], encoder.encode(a[1]), a[2], a[3]);
            jdbc.update("INSERT INTO tb_user_roles (user_id, role_id) VALUES (?, ?)", a[0], a[4]);
            jdbc.update("INSERT INTO tb_user_agreements (user_id, agree_type, agree_version, agreed_at) VALUES (?, 'TERMS', '1.0', NOW())", a[0]);
            jdbc.update("INSERT INTO tb_user_agreements (user_id, agree_type, agree_version, agreed_at) VALUES (?, 'PRIVACY', '1.0', NOW())", a[0]);
        }
    }

    /** The demo accounts that exist and still accept their public password. */
    static List<String> demoUsersStillThere(JdbcTemplate jdbc, PasswordEncoder encoder) {
        List<String> found = new ArrayList<>();
        for (String[] a : ACCOUNTS) {
            List<String> hashes = jdbc.queryForList("SELECT password_hash FROM tb_users WHERE user_id = ?", String.class, a[0]);
            for (String hash : hashes) {
                if (encoder.matches(a[1], hash)) {
                    found.add(a[0]);
                }
            }
        }
        return found;
    }
}
