// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.boards;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Options;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

/** Posts (tb_boards). Every value is bound with #{...}; the search words are text, never SQL. */
@Mapper
public interface BoardMapper {

    /** A post to be added; the id comes back from the database. */
    class NewPost {
        public Long id;
        public String type;
        public String category;
        public String title;
        public String content;
        public String writerId;
        public String writerName;
        public int secret;
        public int popup;
        public LocalDate popupStart;
        public LocalDate popupEnd;
        public String popupTarget;
        public LocalDateTime now;
    }

    @Select("<script>SELECT board_id, board_type, category, title, "
            + "<if test='withContent'>content, </if>"
            + "writer_id, writer_name, is_secret, is_popup, view_count, created_at, "
            + "CASE WHEN answer_content IS NOT NULL AND answer_content &lt;&gt; '' THEN 1 ELSE 0 END AS answered "
            + "FROM tb_boards WHERE board_type = #{type} AND is_deleted = 0 "
            + "<if test='keyword != null'>AND (LOWER(title) LIKE CONCAT('%', LOWER(#{keyword}), '%')"
            + "<if test='!titleOnly'> OR LOWER(content) LIKE CONCAT('%', LOWER(#{keyword}), '%')</if>)</if> "
            + "<if test='category != null'>AND category = #{category}</if> "
            + "ORDER BY board_id DESC LIMIT 1000</script>")
    List<Map<String, Object>> search(@Param("type") String type, @Param("keyword") String keyword,
                                     @Param("category") String category, @Param("withContent") boolean withContent,
                                     @Param("titleOnly") boolean titleOnly);

    @Select("SELECT * FROM tb_boards WHERE board_id = #{id} AND is_deleted = 0")
    Map<String, Object> find(@Param("id") long id);

    @Update("UPDATE tb_boards SET view_count = view_count + 1 WHERE board_id = #{id}")
    void countView(@Param("id") long id);

    @Insert("INSERT INTO tb_boards (board_type, category, title, content, writer_id, writer_name, is_secret, is_popup, "
            + "popup_start_date, popup_end_date, popup_target, created_at) VALUES (#{type}, #{category}, #{title}, #{content}, "
            + "#{writerId}, #{writerName}, #{secret}, #{popup}, #{popupStart}, #{popupEnd}, #{popupTarget}, #{now})")
    @Options(useGeneratedKeys = true, keyProperty = "id", keyColumn = "board_id")
    void insert(NewPost post);

    @Update("UPDATE tb_boards SET category = #{category}, title = #{title}, content = #{content}, is_secret = #{secret}, "
            + "is_popup = #{popup}, popup_start_date = #{popupStart}, popup_end_date = #{popupEnd}, popup_target = #{popupTarget} "
            + "WHERE board_id = #{id}")
    void update(NewPost post);

    @Update("UPDATE tb_boards SET is_deleted = 1 WHERE board_id = #{id}")
    void delete(@Param("id") long id);

    @Update("UPDATE tb_boards SET answer_content = #{answer}, answer_writer_id = #{writerId}, answer_writer_name = #{writerName} WHERE board_id = #{id}")
    void answer(@Param("id") long id, @Param("answer") String answer, @Param("writerId") String writerId,
                @Param("writerName") String writerName);
}
