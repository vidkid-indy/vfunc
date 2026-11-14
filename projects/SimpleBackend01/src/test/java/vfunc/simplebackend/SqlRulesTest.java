// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend;

import static org.junit.jupiter.api.Assertions.assertTrue;

import java.nio.charset.StandardCharsets;
import java.nio.file.Files;
import java.nio.file.Path;
import java.util.ArrayList;
import java.util.List;
import java.util.stream.Stream;
import org.junit.jupiter.api.Test;

/** Source rules that keep SQL injection and dangerous code out (the plan, decision D-052). */
class SqlRulesTest {

    private static List<Path> files(String dir, String... endings) throws Exception {
        List<Path> out = new ArrayList<>();
        try (Stream<Path> walk = Files.walk(Path.of(dir))) {
            walk.filter(Files::isRegularFile).forEach(p -> {
                for (String end : endings) {
                    if (p.toString().endsWith(end)) {
                        out.add(p);
                    }
                }
            });
        }
        return out;
    }

    @Test
    void mappersNeverUseDollarSubstitution() throws Exception {
        // #{...} binds a value; ${...} pastes text into the SQL. Sort orders and column names come from a fixed list in code.
        for (Path p : files("src/main", ".xml", ".java")) {
            String text = Files.readString(p, StandardCharsets.UTF_8);
            boolean mapper = p.toString().endsWith(".xml") || text.contains("org.apache.ibatis");
            if (mapper) {
                assertTrue(!text.contains("${"), "${ } in a mapper: " + p);
            }
        }
    }

    @Test
    void noSqlIsBuiltFromRequestTextInJavaCode() throws Exception {
        for (Path p : files("src/main/java", ".java")) {
            String text = Files.readString(p, StandardCharsets.UTF_8);
            assertTrue(!text.contains("Statement.execute(\"") && !text.contains("createStatement"), "raw statement in " + p);
            assertTrue(!text.contains("Runtime.getRuntime") && !text.contains("ProcessBuilder"), "process start in " + p);
        }
    }

    @Test
    void thereIsNoSecretInTheFiles() throws Exception {
        for (Path p : files("src/main/resources", ".yml", ".properties")) {
            String text = Files.readString(p, StandardCharsets.UTF_8).toLowerCase();
            assertTrue(!text.matches("(?s).*(secret|password)\\s*:\\s*['\"]?[a-z0-9]{8,}.*"), "a literal secret in " + p);
        }
    }
}
