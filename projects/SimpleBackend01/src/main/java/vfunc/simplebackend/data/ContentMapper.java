// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.data;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;

/**
 * What the pages read: settings, dictionary, system messages, menus, licenses, posts for the login
 * page and the popup, and the access log. The keys of a result map are the column names the screens
 * already use (snake_case), as the mock server returns them.
 */
@Mapper
public interface ContentMapper {

    @Select("SELECT config_value FROM tb_config WHERE config_key = #{key}")
    String configValue(@Param("key") String key);

    @Select("SELECT config_key, config_value FROM tb_config")
    List<Map<String, Object>> configPairs();

    @Select("SELECT config_key, config_value, description FROM tb_config ORDER BY config_key")
    List<Map<String, Object>> configAll();

    @Select("SELECT dict_key, dict_value FROM tb_dictionaries WHERE lang_code = #{lang}")
    List<Map<String, Object>> dictionary(@Param("lang") String lang);

    @Select("SELECT msg_key, version, lang_code, title, content, apply_date FROM tb_sys_messages "
            + "WHERE msg_key = #{key} AND lang_code = #{lang} AND is_deleted = 0 "
            + "ORDER BY version DESC, apply_date DESC LIMIT 1")
    Map<String, Object> activeMessage(@Param("key") String key, @Param("lang") String lang);

    @Select("SELECT library_name, version, license_type, homepage_url, used_scope, copyright_notice, license_text "
            + "FROM tb_licenses WHERE is_active = 1 ORDER BY library_name")
    List<Map<String, Object>> publicLicenses();

    @Select("SELECT board_id, board_type, category, title, writer_name, "
            + "created_at FROM tb_boards "
            + "WHERE board_type = #{type} AND is_deleted = 0 AND is_secret = 0 ORDER BY board_id DESC LIMIT #{limit}")
    List<Map<String, Object>> latest(@Param("type") String type, @Param("limit") int limit);

    @Select("SELECT board_id, title, content, popup_target FROM tb_boards WHERE board_type = 'NOTICE' AND is_popup = 1 "
            + "AND is_deleted = 0 AND (popup_start_date IS NULL OR popup_start_date <= #{today}) "
            + "AND (popup_end_date IS NULL OR popup_end_date >= #{today}) ORDER BY board_id DESC")
    List<Map<String, Object>> popups(@Param("today") LocalDate today);

    @Select("SELECT menu_id, parent_id, menu_name, program_id FROM tb_menus WHERE is_active = 1 AND is_deleted = 0 ORDER BY sort_order")
    List<Map<String, Object>> activeMenus();

    @Select("<script>SELECT DISTINCT menu_id FROM tb_role_menus WHERE can_read = 1 AND role_id IN "
            + "<foreach collection='roles' item='r' open='(' separator=',' close=')'>#{r}</foreach></script>")
    List<String> grantedMenus(@Param("roles") List<String> roles);

    @Select("SELECT COUNT(*) FROM tb_menus WHERE menu_id = #{id} AND is_deleted = 0")
    int menuExists(@Param("id") String id);

    @Insert("INSERT INTO tb_access_logs (user_id, user_name, client_ip, action_type, target_menu, detail_msg, created_at) "
            + "VALUES (#{userId}, #{userName}, #{ip}, #{action}, #{menu}, #{detail}, #{now})")
    void log(@Param("userId") String userId, @Param("userName") String userName, @Param("ip") String ip,
             @Param("action") String action, @Param("menu") String menu, @Param("detail") String detail,
             @Param("now") LocalDateTime now);
}
