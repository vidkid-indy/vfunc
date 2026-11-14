// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.system;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Options;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

/** Settings, system messages, the dictionary, licenses, the API list, batch jobs and logs. Values are bound with #{...} only. */
@Mapper
public interface SystemMapper {

    /** A license to be added or changed; the id comes back from the database for a new one. */
    class License {
        public Long id;
        public String name;
        public String version;
        public String type;
        public String url;
        public String scope;
        public String copyright;
        public String text;
        public int active;
    }

    // --- settings --------------------------------------------------------------------------------

    @Select("SELECT COUNT(*) FROM tb_config WHERE config_key = #{key}")
    int configExists(@Param("key") String key);

    @Update("UPDATE tb_config SET config_value = #{value} WHERE config_key = #{key}")
    void setConfig(@Param("key") String key, @Param("value") String value);

    @Select("SELECT COUNT(*) FROM tb_sys_messages WHERE msg_key = #{key} AND is_deleted = 0")
    int messageExists(@Param("key") String key);

    // --- system messages -------------------------------------------------------------------------

    @Select("<script>SELECT msg_key, version, lang_code, title, content, apply_date FROM tb_sys_messages WHERE is_deleted = 0 "
            + "<if test='key != null'>AND LOWER(msg_key) LIKE CONCAT('%', LOWER(#{key}), '%')</if> "
            + "<if test='lang != null'>AND lang_code = #{lang}</if> ORDER BY msg_key, lang_code, version DESC</script>")
    List<Map<String, Object>> messages(@Param("key") String key, @Param("lang") String lang);

    @Select("SELECT is_deleted FROM tb_sys_messages WHERE msg_key = #{key} AND version = #{version} AND lang_code = #{lang}")
    Integer messageDeleted(@Param("key") String key, @Param("version") String version, @Param("lang") String lang);

    @Update("UPDATE tb_sys_messages SET title = #{title}, content = #{content}, apply_date = #{date}, is_deleted = 0 "
            + "WHERE msg_key = #{key} AND version = #{version} AND lang_code = #{lang}")
    void updateMessage(@Param("key") String key, @Param("version") String version, @Param("lang") String lang,
                       @Param("title") String title, @Param("content") String content, @Param("date") LocalDate date);

    @Insert("INSERT INTO tb_sys_messages (msg_key, version, lang_code, title, content, apply_date, created_at) "
            + "VALUES (#{key}, #{version}, #{lang}, #{title}, #{content}, #{date}, #{now})")
    void insertMessage(@Param("key") String key, @Param("version") String version, @Param("lang") String lang,
                       @Param("title") String title, @Param("content") String content, @Param("date") LocalDate date,
                       @Param("now") LocalDateTime now);

    @Select("SELECT COUNT(*) FROM tb_sys_messages WHERE msg_key = #{key} AND lang_code = #{lang} AND is_deleted = 0")
    int messageVersions(@Param("key") String key, @Param("lang") String lang);

    @Update("UPDATE tb_sys_messages SET is_deleted = 1 WHERE msg_key = #{key} AND version = #{version} AND lang_code = #{lang}")
    void deleteMessage(@Param("key") String key, @Param("version") String version, @Param("lang") String lang);

    // --- the dictionary --------------------------------------------------------------------------

    @Select("SELECT dict_key, lang_code, dict_value FROM tb_dictionaries ORDER BY dict_key")
    List<Map<String, Object>> dictionary();

    @Select("SELECT COUNT(*) FROM tb_dictionaries WHERE dict_key = #{key}")
    int keyExists(@Param("key") String key);

    @Insert("INSERT INTO tb_dictionaries (dict_key, lang_code, dict_value) VALUES (#{key}, #{lang}, #{value}) "
            + "ON DUPLICATE KEY UPDATE dict_value = #{value}")
    void putKey(@Param("key") String key, @Param("lang") String lang, @Param("value") String value);

    @Select("SELECT (SELECT COUNT(*) FROM tb_menus WHERE menu_name = #{key}) + (SELECT COUNT(*) FROM tb_common_codes WHERE code_name = #{key}) "
            + "+ (SELECT COUNT(*) FROM tb_common_code_groups WHERE group_name = #{key})")
    int keyUses(@Param("key") String key);

    @Delete("DELETE FROM tb_dictionaries WHERE dict_key = #{key}")
    void deleteKey(@Param("key") String key);

    // --- licenses --------------------------------------------------------------------------------

    @Select("<script>SELECT license_id, library_name, version, license_type, homepage_url, used_scope, copyright_notice, license_text, is_active "
            + "FROM tb_licenses WHERE 1 = 1 "
            + "<if test='q != null'>AND (LOWER(library_name) LIKE CONCAT('%', LOWER(#{q}), '%') OR LOWER(used_scope) LIKE CONCAT('%', LOWER(#{q}), '%'))</if> "
            + "<if test='type != null'>AND license_type = #{type}</if> ORDER BY library_name</script>")
    List<Map<String, Object>> licenses(@Param("q") String q, @Param("type") String type);

    @Select("SELECT COUNT(*) FROM tb_licenses WHERE license_id = #{id}")
    int licenseExists(@Param("id") long id);

    @Insert("INSERT INTO tb_licenses (library_name, version, license_type, homepage_url, used_scope, copyright_notice, license_text, is_active) "
            + "VALUES (#{name}, #{version}, #{type}, #{url}, #{scope}, #{copyright}, #{text}, #{active})")
    @Options(useGeneratedKeys = true, keyProperty = "id", keyColumn = "license_id")
    void insertLicense(License license);

    @Update("UPDATE tb_licenses SET library_name = #{name}, version = #{version}, license_type = #{type}, homepage_url = #{url}, "
            + "used_scope = #{scope}, copyright_notice = #{copyright}, license_text = #{text}, is_active = #{active} WHERE license_id = #{id}")
    void updateLicense(License license);

    @Delete("DELETE FROM tb_licenses WHERE license_id = #{id}")
    void deleteLicense(@Param("id") long id);

    // --- the API list ----------------------------------------------------------------------------

    @Select("<script>SELECT * FROM tb_apis WHERE 1 = 1 "
            + "<if test='q != null'>AND (LOWER(api_id) LIKE CONCAT('%', LOWER(#{q}), '%') OR LOWER(api_name) LIKE CONCAT('%', LOWER(#{q}), '%') "
            + "OR LOWER(api_url) LIKE CONCAT('%', LOWER(#{q}), '%'))</if> "
            + "<if test='group != null'>AND api_group = #{group}</if> <if test='status != null'>AND api_status = #{status}</if> "
            + "ORDER BY api_group, api_id</script>")
    List<Map<String, Object>> apis(@Param("q") String q, @Param("group") String group, @Param("status") String status);

    @Select("SELECT DISTINCT api_group FROM tb_apis ORDER BY api_group")
    List<String> apiGroups();

    @Select("SELECT history_id, api_id, api_version, change_type, change_log, updated_by, updated_at FROM tb_api_history "
            + "WHERE api_id = #{id} ORDER BY history_id DESC")
    List<Map<String, Object>> apiHistory(@Param("id") String id);

    @Select("SELECT api_version FROM tb_apis WHERE api_id = #{id}")
    List<String> apiVersion(@Param("id") String id);

    @Insert("INSERT INTO tb_apis (api_id, api_group, api_name, api_method, api_url, used_in_forms, api_version, api_status, dev_status, "
            + "developer_id, description, created_at, updated_at) VALUES (#{id}, #{group}, #{name}, #{method}, #{url}, #{forms}, #{version}, "
            + "#{status}, #{devStatus}, #{developer}, #{description}, #{now}, #{now})")
    void insertApi(@Param("id") String id, @Param("group") String group, @Param("name") String name, @Param("method") String method,
                   @Param("url") String url, @Param("forms") String forms, @Param("version") String version,
                   @Param("status") String status, @Param("devStatus") String devStatus, @Param("developer") String developer,
                   @Param("description") String description, @Param("now") LocalDateTime now);

    @Update("UPDATE tb_apis SET api_group = #{group}, api_name = #{name}, api_method = #{method}, api_url = #{url}, used_in_forms = #{forms}, "
            + "api_version = #{version}, api_status = #{status}, dev_status = #{devStatus}, developer_id = #{developer}, description = #{description}, "
            + "updated_at = #{now} WHERE api_id = #{id}")
    void updateApi(@Param("id") String id, @Param("group") String group, @Param("name") String name, @Param("method") String method,
                   @Param("url") String url, @Param("forms") String forms, @Param("version") String version,
                   @Param("status") String status, @Param("devStatus") String devStatus, @Param("developer") String developer,
                   @Param("description") String description, @Param("now") LocalDateTime now);

    @Insert("INSERT INTO tb_api_history (api_id, api_version, change_type, change_log, updated_by, updated_at) "
            + "VALUES (#{id}, #{version}, #{type}, #{log}, #{by}, #{now})")
    void insertHistory(@Param("id") String id, @Param("version") String version, @Param("type") String type,
                       @Param("log") String log, @Param("by") String by, @Param("now") LocalDateTime now);

    @Delete("DELETE FROM tb_api_history WHERE api_id = #{id}")
    void deleteHistory(@Param("id") String id);

    @Delete("DELETE FROM tb_apis WHERE api_id = #{id}")
    void deleteApi(@Param("id") String id);

    // --- batch jobs ------------------------------------------------------------------------------

    @Select("SELECT user_id FROM tb_users WHERE status = 'ACTIVE' AND user_id <> #{self} AND COALESCE(last_login_at, created_at) < #{limit}")
    List<String> inactiveUsers(@Param("self") String self, @Param("limit") LocalDateTime limit);

    @Update("UPDATE tb_users SET status = 'DORMANT' WHERE user_id = #{id}")
    void makeDormant(@Param("id") String id);

    @Select("SELECT COUNT(*) FROM tb_access_logs WHERE created_at < #{limit}")
    int oldLogs(@Param("limit") LocalDateTime limit);

    @Delete("DELETE FROM tb_access_logs WHERE created_at < #{limit}")
    void deleteOldLogs(@Param("limit") LocalDateTime limit);

    @Insert("INSERT INTO tb_batch_logs (job_key, job_name, status, processed_count, message, executed_at) "
            + "VALUES (#{key}, #{name}, #{status}, #{count}, #{message}, #{now})")
    void batchLog(@Param("key") String key, @Param("name") String name, @Param("status") String status, @Param("count") int count,
                  @Param("message") String message, @Param("now") LocalDateTime now);

    @Select("<script>SELECT batch_id, job_key, job_name, status, processed_count, message, executed_at FROM tb_batch_logs "
            + "<if test='key != null'>WHERE LOWER(job_key) LIKE CONCAT('%', LOWER(#{key}), '%')</if> ORDER BY batch_id DESC LIMIT 200</script>")
    List<Map<String, Object>> batchLogs(@Param("key") String key);

    @Select("<script>SELECT log_id, operator_id, target_user_id, action_type, action_reason, action_at FROM tb_privacy_access_logs "
            + "<if test='id != null'>WHERE LOWER(operator_id) LIKE CONCAT('%', LOWER(#{id}), '%') OR LOWER(target_user_id) LIKE CONCAT('%', LOWER(#{id}), '%')</if> "
            + "ORDER BY log_id DESC LIMIT 200</script>")
    List<Map<String, Object>> privacyLogs(@Param("id") String id);

    // --- access log and menu log -----------------------------------------------------------------

    @Select("<script>SELECT log_id, user_id, user_name, client_ip, action_type, target_menu, detail_msg, created_at FROM tb_access_logs WHERE 1 = 1 "
            + "<if test='from != null'>AND created_at &gt;= #{from}</if> <if test='to != null'>AND created_at &lt;= #{to}</if> "
            + "<if test='user != null'>AND (LOWER(user_id) LIKE CONCAT('%', LOWER(#{user}), '%') OR LOWER(user_name) LIKE CONCAT('%', LOWER(#{user}), '%'))</if> "
            + "<if test='action != null'>AND action_type = #{action}</if> ORDER BY log_id DESC LIMIT 1000</script>")
    List<Map<String, Object>> accessLogs(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to,
                                         @Param("user") String user, @Param("action") String action);

    @Select("SELECT DISTINCT action_type FROM tb_access_logs ORDER BY action_type")
    List<String> actionTypes();

    @Select("<script>SELECT l.target_menu AS menu_id, m.menu_name AS menu_name, COUNT(*) AS views, COUNT(DISTINCT l.user_id) AS visitors, "
            + "MAX(l.created_at) AS last_at FROM tb_access_logs l LEFT JOIN tb_menus m ON m.menu_id = l.target_menu "
            + "WHERE l.action_type = 'PAGE_VIEW' AND l.target_menu IS NOT NULL "
            + "<if test='from != null'>AND l.created_at &gt;= #{from}</if> <if test='to != null'>AND l.created_at &lt;= #{to}</if> "
            + "GROUP BY l.target_menu, m.menu_name ORDER BY views DESC, l.target_menu</script>")
    List<Map<String, Object>> menuLogs(@Param("from") LocalDateTime from, @Param("to") LocalDateTime to);
}
