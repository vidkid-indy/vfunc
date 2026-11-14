// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.boards;

import static vfunc.simplebackend.common.Input.atMost;
import static vfunc.simplebackend.common.Input.list;
import static vfunc.simplebackend.common.Input.orNull;
import static vfunc.simplebackend.common.Input.text;

import java.time.Duration;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import vfunc.simplebackend.api.ApiException;
import vfunc.simplebackend.auth.AuthService;
import vfunc.simplebackend.auth.SessionUser;
import vfunc.simplebackend.common.Dates;
import vfunc.simplebackend.common.RateLimiter;

/**
 * The posts: notices, the free board, the FAQ and the questions. The kind decides who may write: notices and
 * the FAQ are for administrators; the board and the questions are for any signed-in user, who changes or
 * deletes their own (a question only until it is answered). A secret question is read by its writer and the
 * administrators only. The HTML of the editor is cleaned here with an allow list (HtmlCleaner) before it is
 * stored; a question and an answer are plain text. The rules are those of the mock server (boards.js).
 */
@Service
@Transactional
public class BoardService {

    private static final String ADMIN = "R_ADMIN";
    private static final List<String> TYPES = List.of("NOTICE", "FREE", "FAQ", "QNA");
    private static final List<String> ADMIN_ONLY = List.of("NOTICE", "FAQ");
    private static final List<String> TARGETS = List.of("ALL", "R_ADMIN", "R_USER", "R_DEV");
    private static final Pattern DATE = Pattern.compile("^\\d{4}-\\d{2}-\\d{2}$");
    private static final int MAX_INPUT = 2_000_000;   // what the sanitizer is given at most
    private static final int MAX_CONTENT = 1_000_000; // what is stored at most

    private final BoardMapper db;
    private final AuthService auth;
    private final RateLimiter limiter;

    public BoardService(BoardMapper db, AuthService auth, RateLimiter limiter) {
        this.db = db;
        this.auth = auth;
        this.limiter = limiter;
    }

    private static boolean isAdmin(SessionUser user) {
        return user.roles().contains(ADMIN);
    }

    private static String typeOf(Object value) {
        String type = text(value);
        if (!TYPES.contains(type)) {
            throw new ApiException(400, "BAD_TYPE", "The kind of post is unknown.");
        }
        return type;
    }

    private Map<String, Object> find(Object id) {
        long number;
        try {
            number = Long.parseLong(text(id));
        } catch (NumberFormatException e) {
            throw new ApiException(404, "NOT_FOUND", "The post is not there.");
        }
        Map<String, Object> row = db.find(number);
        if (row == null) {
            throw new ApiException(404, "NOT_FOUND", "The post is not there.");
        }
        return row;
    }

    private static boolean flag(Object value) {
        return value instanceof Number n ? n.intValue() != 0 : Boolean.parseBoolean(String.valueOf(value));
    }

    /** A secret question is for its writer and the administrators. */
    private static boolean canRead(Map<String, Object> row, SessionUser user) {
        return !flag(row.get("is_secret")) || user.id().equals(row.get("writer_id")) || isAdmin(user);
    }

    /** May this user change or delete the post? */
    private static boolean canWrite(Map<String, Object> row, SessionUser user) {
        if (isAdmin(user)) {
            return true;
        }
        if (ADMIN_ONLY.contains(String.valueOf(row.get("board_type")))) {
            return false;
        }
        if (!user.id().equals(row.get("writer_id"))) {
            return false;
        }
        Object answer = row.get("answer_content");
        return !"QNA".equals(row.get("board_type")) || answer == null || String.valueOf(answer).isEmpty();
    }

    private static Map<String, Object> view(Map<String, Object> row, SessionUser user) {
        Map<String, Object> out = new LinkedHashMap<>(row);
        out.put("is_secret", flag(row.get("is_secret")) ? 1 : 0);
        out.put("can_write", canWrite(row, user));
        out.put("can_answer", isAdmin(user));
        return Dates.plain(List.of(out)).get(0);
    }

    /** The list of a kind. A secret question shows its title to everybody, its text to nobody here. */
    public List<Map<String, Object>> search(Map<String, String> q) {
        String kind = typeOf(q.get("type"));
        String keyword = orNull(atMost(text(q.get("keyword")), "The search", 100));
        String category = orNull(atMost(text(q.get("category")), "The category", 50));
        return Dates.plain(db.search(kind, keyword, category, kind.equals("FAQ"), kind.equals("QNA")));
    }

    /** One post with its text; reading counts a view (not the writer's own, not the FAQ). */
    public Map<String, Object> get(String id, SessionUser user) {
        Map<String, Object> row = find(id);
        if (!canRead(row, user)) {
            throw new ApiException(403, "FORBIDDEN", "This question is secret.");
        }
        if (!user.id().equals(row.get("writer_id")) && !"FAQ".equals(row.get("board_type"))) {
            db.countView(((Number) row.get("board_id")).longValue());
            row.put("view_count", ((Number) row.get("view_count")).intValue() + 1);
        }
        return view(row, user);
    }

    /** Adds a post, or changes one (when `id` is given). */
    public Map<String, Object> save(Map<String, Object> p, SessionUser user, String ip) {
        limiter.check("post:" + user.id(), 30, Duration.ofMinutes(1));
        String type = typeOf(p.get("type"));
        if (ADMIN_ONLY.contains(type) && !isAdmin(user)) {
            throw new ApiException(403, "FORBIDDEN", "Only an administrator writes this kind.");
        }
        String title = text(p.get("title"));
        String raw = p.get("content") instanceof String s ? s : "";
        if (raw.length() > MAX_INPUT) {
            throw new ApiException(400, "TOO_LONG", "The text is too long.");
        }
        boolean question = type.equals("QNA");
        String content = question ? raw.trim() : HtmlCleaner.clean(raw);
        boolean empty = question ? content.isEmpty() : !HtmlCleaner.hasContent(content);
        if (title.isEmpty() || empty) {
            throw new ApiException(400, "REQUIRED", "The title and the text are required.");
        }
        if (title.length() > 200) {
            throw new ApiException(400, "REQUIRED", "The title is too long.");
        }
        if (content.length() > MAX_CONTENT) {
            throw new ApiException(400, "TOO_LONG", "The text is too long.");
        }

        boolean popup = type.equals("NOTICE") && flag(p.get("isPopup"));
        String start = popup ? text(p.get("popupStart")) : "";
        String end = popup ? text(p.get("popupEnd")) : "";
        String target = popup ? (text(p.get("popupTarget")).isEmpty() ? "ALL" : text(p.get("popupTarget"))) : "ALL";
        LocalDate startDate = null;
        LocalDate endDate = null;
        if (popup) {
            startDate = day(start);
            endDate = day(end);
            if (startDate != null && endDate != null && startDate.isAfter(endDate)) {
                throw new ApiException(400, "BAD_DATE", "The dates of the popup are not right.");
            }
            if (!TARGETS.contains(target)) {
                throw new ApiException(400, "BAD_TARGET", "The target of the popup is unknown.");
            }
        }
        String category = type.equals("NOTICE") || type.equals("FAQ") ? orNull(atMost(text(p.get("category")), "The category", 50)) : null;
        int secret = question && flag(p.get("isSecret")) ? 1 : 0;

        BoardMapper.NewPost post = new BoardMapper.NewPost();
        post.type = type;
        post.category = category;
        post.title = title;
        post.content = content;
        post.secret = secret;
        post.popup = popup ? 1 : 0;
        post.popupStart = startDate;
        post.popupEnd = endDate;
        post.popupTarget = target;

        Object id = p.get("id");
        if (id != null && !text(id).isEmpty()) {
            Map<String, Object> row = find(id);
            if (!type.equals(row.get("board_type"))) {
                throw new ApiException(400, "BAD_TYPE", "The kind of a post does not change.");
            }
            if (!canWrite(row, user)) {
                throw new ApiException(403, "FORBIDDEN", "You may not change this post.");
            }
            post.id = ((Number) row.get("board_id")).longValue();
            db.update(post);
            auth.log(user, ip, "UPDATE", "boards", type + " #" + post.id);
        } else {
            post.writerId = user.id();
            post.writerName = user.name();
            post.now = LocalDateTime.now();
            db.insert(post);
            auth.log(user, ip, "CREATE", "boards", type + " #" + post.id);
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", post.id);
        return out;
    }

    private static LocalDate day(String text) {
        if (text.isEmpty()) {
            return null;
        }
        if (!DATE.matcher(text).matches()) {
            throw new ApiException(400, "BAD_DATE", "The dates of the popup are not right.");
        }
        try {
            return LocalDate.parse(text);
        } catch (DateTimeParseException e) {
            throw new ApiException(400, "BAD_DATE", "The dates of the popup are not right.");
        }
    }

    /** Deletes posts (kept in the table, marked). All or none: one that may not be deleted stops the call. */
    public Map<String, Object> delete(Map<String, Object> p, SessionUser user, String ip) {
        List<String> ids = p.get("ids") instanceof List<?> ? list(p.get("ids")) : list(java.util.Collections.singletonList(p.get("ids")));
        if (ids.size() > 100) {
            throw new ApiException(400, "TOO_LONG", "Too many posts at once.");
        }
        List<Map<String, Object>> rows = new ArrayList<>();
        for (String id : ids) {
            rows.add(find(id));
        }
        for (Map<String, Object> row : rows) {
            if (!canWrite(row, user)) {
                throw new ApiException(403, "FORBIDDEN", "You may not delete this post.");
            }
        }
        for (Map<String, Object> row : rows) {
            long id = ((Number) row.get("board_id")).longValue();
            db.delete(id);
            auth.log(user, ip, "DELETE", "boards", row.get("board_type") + " #" + id);
        }
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("deleted", rows.size());
        return out;
    }

    /** The answer of an administrator to a question (plain text). */
    public Map<String, Object> answer(Map<String, Object> p, SessionUser user, String ip) {
        if (!isAdmin(user)) {
            throw new ApiException(403, "FORBIDDEN", "Only an administrator answers.");
        }
        Map<String, Object> row = find(p.get("id"));
        if (!"QNA".equals(row.get("board_type"))) {
            throw new ApiException(400, "BAD_TYPE", "Only a question has an answer.");
        }
        String body = text(p.get("answer"));
        if (body.isEmpty()) {
            throw new ApiException(400, "REQUIRED", "The answer is required.");
        }
        atMost(body, "The answer", 20000);
        long id = ((Number) row.get("board_id")).longValue();
        db.answer(id, body, user.id(), user.name());
        auth.log(user, ip, "ANSWER", "boards", "QNA #" + id);
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("id", id);
        return out;
    }
}
