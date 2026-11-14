// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.auth;

import java.nio.charset.StandardCharsets;
import java.security.GeneralSecurityException;
import java.security.MessageDigest;
import java.security.SecureRandom;
import java.util.Base64;
import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import org.springframework.stereotype.Component;
import vfunc.simplebackend.config.AppProperties;

/**
 * Keyed hashes (HMAC-SHA-256) for one-time codes and tickets, so that a copy of the database alone
 * cannot give a code. Outside the demo profile the key is the configured secret (Bootstrap makes sure
 * it exists); the demo profile uses a random key that lives as long as the process.
 */
@Component
public class Secrets {

    private static final SecureRandom RANDOM = new SecureRandom();

    private final byte[] key;

    public Secrets(AppProperties properties) {
        String secret = properties.secret();
        if (secret == null || secret.isBlank()) {
            key = new byte[32];
            RANDOM.nextBytes(key);
        } else {
            key = secret.getBytes(StandardCharsets.UTF_8);
        }
    }

    public String hmac(String purpose, String value) {
        try {
            Mac mac = Mac.getInstance("HmacSHA256");
            mac.init(new SecretKeySpec(key, "HmacSHA256"));
            byte[] out = mac.doFinal((purpose + ":" + value).getBytes(StandardCharsets.UTF_8));
            return Base64.getUrlEncoder().withoutPadding().encodeToString(out);
        } catch (GeneralSecurityException e) {
            throw new IllegalStateException(e);
        }
    }

    public boolean same(String a, String b) {
        return MessageDigest.isEqual(a.getBytes(StandardCharsets.UTF_8), b.getBytes(StandardCharsets.UTF_8));
    }

    /** A random six-digit code. */
    public String code() {
        return String.valueOf(100000 + RANDOM.nextInt(900000));
    }

    /** A random ticket (192 bits). */
    public String ticket() {
        byte[] bytes = new byte[24];
        RANDOM.nextBytes(bytes);
        return Base64.getUrlEncoder().withoutPadding().encodeToString(bytes);
    }
}
