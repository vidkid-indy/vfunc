// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.LinkedHashMap;
import java.util.Map;
import java.util.regex.Matcher;
import java.util.regex.Pattern;
import org.junit.jupiter.api.Test;
import vfunc.simplebackend.api.Calls;

/**
 * The call table of the back end is the contract of the front end: it must list exactly the 67 calls
 * of js/api/routes.js of SimpleFrontend01, with the same method and path, and the access level of each
 * call must follow what routes.js says in its comments (public / administrator / developer).
 */
class ContractTest {

    private static final Pattern ROW = Pattern.compile(
            "^\\s+'([\\w.]+)': \\['(GET|POST)', '([^']+)'\\](?:,)?\\s*(?://\\s*(.*))?$");

    private static Map<String, String[]> routes() throws Exception {
        Path file = Path.of(System.getProperty("simplefrontend.dir"), "js", "api", "routes.js");
        Map<String, String[]> rows = new LinkedHashMap<>();
        for (String line : Files.readAllLines(file, StandardCharsets.UTF_8)) {
            Matcher m = ROW.matcher(line);
            if (m.matches()) {
                rows.put(m.group(1), new String[] {m.group(2), m.group(3), m.group(4) == null ? "" : m.group(4).trim()});
            }
        }
        return rows;
    }

    @Test
    void theTableListsTheCallsOfTheFrontEnd() throws Exception {
        Map<String, String[]> routes = routes();
        assertEquals(67, routes.size(), "routes.js should list 67 calls");
        assertEquals(routes.size(), Calls.ALL.size(), "the table has a different number of calls");
        for (Calls.Call call : Calls.ALL) {
            String[] row = routes.get(call.name());
            assertTrue(row != null, "not in routes.js: " + call.name());
            assertEquals(row[0], call.method().name(), call.name() + " method");
            assertEquals("/api" + row[1], call.path(), call.name() + " path");
        }
    }

    @Test
    void theAccessLevelFollowsTheCommentsOfTheFrontEnd() throws Exception {
        for (Map.Entry<String, String[]> e : routes().entrySet()) {
            String note = e.getValue()[2];
            Calls.Access expected;
            if (note.startsWith("public")) {
                expected = Calls.Access.PUBLIC;
            } else if (note.startsWith("administrator, developer")) {
                expected = Calls.Access.ADMIN_OR_DEV;
            } else if (note.startsWith("administrator")) {
                expected = Calls.Access.ADMIN;
            } else {
                continue; // the other calls need a signed-in user; the exceptions are checked below
            }
            Calls.Call call = Calls.ALL.stream().filter(c -> c.name().equals(e.getKey())).findFirst().orElseThrow();
            assertEquals(expected, call.access(), e.getKey());
        }
    }

    @Test
    void theCountsPerAccessLevelAreWhatWeReviewed() {
        // A change of these numbers means a call became more or less open: review it on purpose.
        assertEquals(11, Calls.withAccess(Calls.Access.PUBLIC).size());
        assertEquals(5, Calls.withAccess(Calls.Access.ADMIN_OR_DEV).size());
        assertEquals(36, Calls.withAccess(Calls.Access.ADMIN).size());
        assertEquals(15, Calls.withAccess(Calls.Access.USER).size());
    }

    @Test
    void thePublicCallsAreTheOnesYouExpect() {
        var names = Calls.withAccess(Calls.Access.PUBLIC).stream().map(Calls.Call::name).sorted().toList();
        System.out.println("PUBLIC calls: " + names);
        assertTrue(names.contains("auth.login"));
        assertTrue(names.contains("auth.register"));
        assertTrue(!names.contains("config.save"), "config.save must never be public");
    }
}
