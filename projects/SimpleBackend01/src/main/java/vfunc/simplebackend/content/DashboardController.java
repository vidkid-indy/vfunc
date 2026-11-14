// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.content;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;
import vfunc.simplebackend.auth.SessionSupport;
import vfunc.simplebackend.auth.SessionUser;
import vfunc.simplebackend.common.Dates;

/**
 * The numbers of the dashboard. The server decides who sees which: an administrator everything, a
 * developer the state of the APIs, a user their own questions and the notices.
 */
@RestController
public class DashboardController {

    /** Counts only; every value is bound. */
    @Mapper
    public interface DashboardMapper {
        @Select("SELECT board_id, title, created_at FROM tb_boards WHERE board_type = 'NOTICE' AND is_deleted = 0 ORDER BY board_id DESC LIMIT 5")
        List<Map<String, Object>> notices();

        @Select("SELECT board_type AS type, COUNT(*) AS n FROM tb_boards WHERE is_deleted = 0 AND is_secret = 0 GROUP BY board_type ORDER BY board_type")
        List<Map<String, Object>> posts();

        @Select("SELECT COUNT(*) FROM tb_boards WHERE board_type = 'QNA' AND writer_id = #{id} AND is_deleted = 0")
        long myQuestions(@Param("id") String id);

        @Select("SELECT COUNT(*) FROM tb_boards WHERE board_type = 'QNA' AND writer_id = #{id} AND is_deleted = 0 "
                + "AND answer_content IS NOT NULL AND answer_content <> ''")
        long myAnswered(@Param("id") String id);

        @Select("SELECT COUNT(*) FROM tb_users")
        long users();

        @Select("SELECT COUNT(*) FROM tb_users WHERE status = 'PENDING'")
        long pendingUsers();

        @Select("SELECT COUNT(*) FROM tb_boards WHERE board_type = 'QNA' AND is_deleted = 0 AND (answer_content IS NULL OR answer_content = '')")
        long questionsWaiting();

        @Select("SELECT COUNT(*) FROM tb_apis")
        long apis();

        @Select("SELECT COUNT(*) FROM tb_apis WHERE dev_status = #{status}")
        long apisBy(@Param("status") String status);
    }

    private final DashboardMapper mapper;
    private final SessionSupport session;

    public DashboardController(DashboardMapper mapper, SessionSupport session) {
        this.mapper = mapper;
        this.session = session;
    }

    @GetMapping("/api/dashboard/stats")
    public Map<String, Object> stats() {
        SessionUser me = session.require();
        boolean admin = me.roles().contains("R_ADMIN");
        boolean dev = me.roles().contains("R_DEV");
        Map<String, Object> out = new LinkedHashMap<>();
        out.put("notices", Dates.plain(mapper.notices()));
        out.put("posts", mapper.posts());
        Map<String, Object> mine = new LinkedHashMap<>();
        mine.put("total", mapper.myQuestions(me.id()));
        mine.put("answered", mapper.myAnswered(me.id()));
        out.put("myQna", mine);
        // The parts a role does not see are null, as the mock server answers (the screens test for null).
        out.put("users", null);
        out.put("qnaWaiting", null);
        out.put("apis", null);
        if (admin) {
            Map<String, Object> users = new LinkedHashMap<>();
            users.put("total", mapper.users());
            users.put("pending", mapper.pendingUsers());
            out.put("users", users);
            out.put("qnaWaiting", mapper.questionsWaiting());
        }
        if (admin || dev) {
            Map<String, Object> apis = new LinkedHashMap<>();
            apis.put("total", mapper.apis());
            apis.put("ready", mapper.apisBy("READY"));
            apis.put("doing", mapper.apisBy("DOING"));
            apis.put("done", mapper.apisBy("DONE"));
            out.put("apis", apis);
        }
        return out;
    }
}
