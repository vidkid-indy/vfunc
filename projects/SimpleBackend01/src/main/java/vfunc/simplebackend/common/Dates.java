// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.common;

import java.time.LocalDateTime;
import java.time.format.DateTimeFormatter;
import java.util.List;
import java.util.Map;

/** Dates the way the screens read them: "2026-11-12 09:00:00" (the same on H2 and MySQL, formatted here, not in SQL). */
public final class Dates {

    private static final DateTimeFormatter PLAIN = DateTimeFormatter.ofPattern("yyyy-MM-dd HH:mm:ss");

    private Dates() {
    }

    public static List<Map<String, Object>> plain(List<Map<String, Object>> rows) {
        for (Map<String, Object> row : rows) {
            for (Map.Entry<String, Object> e : row.entrySet()) {
                if (e.getValue() instanceof LocalDateTime t) {
                    e.setValue(t.format(PLAIN));
                } else if (e.getValue() instanceof java.sql.Timestamp t) { // a log's time (MySQL / H2 give a Timestamp)
                    e.setValue(t.toLocalDateTime().format(PLAIN));
                } else if (e.getValue() instanceof java.sql.Date d) {
                    e.setValue(d.toLocalDate().toString()); // a day: "2026-11-12"
                } else if (e.getValue() instanceof java.time.LocalDate d) {
                    e.setValue(d.toString());
                }
            }
        }
        return rows;
    }
}
