// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.auth;

import java.io.Serializable;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

/** Who is signed in: what the session keeps (never the password or its hash). */
public record SessionUser(String id, String name, String email, List<String> roles) implements Serializable {

    /** The shape the front end reads: { id, name, email, roles }. */
    public Map<String, Object> toJson() {
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", id);
        out.put("name", name);
        out.put("email", email);
        out.put("roles", roles);
        return out;
    }
}
