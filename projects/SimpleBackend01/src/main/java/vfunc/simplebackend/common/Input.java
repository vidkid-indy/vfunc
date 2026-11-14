// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.common;

import java.util.ArrayList;
import java.util.List;
import java.util.Map;
import vfunc.simplebackend.api.ApiException;

/** Reads the loose JSON of a request body into plain values, and refuses what does not fit. */
public final class Input {

    private Input() {
    }

    public static Map<String, Object> body(Map<String, Object> body) {
        return body == null ? Map.of() : body;
    }

    /** A trimmed text; a number or a flag becomes its text, anything else (a list, an object) is empty. */
    public static String text(Object value) {
        if (value instanceof String || value instanceof Number || value instanceof Boolean) {
            return String.valueOf(value).trim();
        }
        return "";
    }

    public static String required(Object value, String what, int max) {
        String text = text(value);
        if (text.isEmpty()) {
            throw new ApiException(400, "REQUIRED", what + " is required.");
        }
        return atMost(text, what, max);
    }

    public static String atMost(String text, String what, int max) {
        if (text.length() > max) {
            throw new ApiException(400, "TOO_LONG", what + " is " + max + " letters at most.");
        }
        return text;
    }

    /** A list of texts; anything that is not a list is an empty list. At most 500 items. */
    public static List<String> list(Object value) {
        List<String> out = new ArrayList<>();
        if (value instanceof List<?> items) {
            for (Object item : items) {
                String t = text(item);
                if (!t.isEmpty() && out.size() < 500) {
                    out.add(t);
                }
            }
        }
        return out;
    }

    public static int integer(Object value, int fallback) {
        try {
            String t = text(value);
            return t.isEmpty() ? fallback : (int) Math.max(-1000000, Math.min(1000000, Long.parseLong(t.split("\\.")[0])));
        } catch (NumberFormatException e) {
            return fallback;
        }
    }

    /** True unless the value is false or 0 (the screens send active: false to switch something off). */
    public static boolean flagOn(Object value) {
        return !(Boolean.FALSE.equals(value) || (value instanceof Number n && n.intValue() == 0));
    }

    public static String orNull(String text) {
        return text.isEmpty() ? null : text;
    }
}
