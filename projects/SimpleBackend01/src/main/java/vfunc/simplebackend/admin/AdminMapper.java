// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.admin;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

/** Administration: codes, roles, what a role may open, users, menus. Values are bound with #{...} only. */
@Mapper
public interface AdminMapper {

    // --- common codes ----------------------------------------------------------------------------

    @Select("SELECT group_id, group_name, description FROM tb_common_code_groups WHERE is_deleted = 0 "
            + "AND (LOWER(group_id) LIKE CONCAT('%', LOWER(#{q}), '%') OR LOWER(group_name) LIKE CONCAT('%', LOWER(#{q}), '%')) ORDER BY group_id")
    List<Map<String, Object>> groups(@Param("q") String q);

    @Select("<script>SELECT group_id, code_id, code_name, sort_order, is_active FROM tb_common_codes WHERE is_deleted = 0 "
            + "<if test='groupId != null'>AND group_id = #{groupId}</if> ORDER BY group_id, sort_order, code_id</script>")
    List<Map<String, Object>> codes(@Param("groupId") String groupId);

    @Select("SELECT is_deleted FROM tb_common_code_groups WHERE group_id = #{id}")
    Integer groupDeleted(@Param("id") String id);

    @Insert("INSERT INTO tb_common_code_groups (group_id, group_name, description) VALUES (#{id}, #{name}, #{description})")
    void insertGroup(@Param("id") String id, @Param("name") String name, @Param("description") String description);

    @Update("UPDATE tb_common_code_groups SET group_name = #{name}, description = #{description}, is_deleted = 0 WHERE group_id = #{id}")
    int updateGroup(@Param("id") String id, @Param("name") String name, @Param("description") String description);

    @Update("UPDATE tb_common_codes SET is_deleted = 1 WHERE group_id = #{id}")
    void deleteCodesOfGroup(@Param("id") String id);

    @Update("UPDATE tb_common_code_groups SET is_deleted = 1 WHERE group_id = #{id} AND is_deleted = 0")
    int deleteGroup(@Param("id") String id);

    @Select("SELECT is_deleted FROM tb_common_codes WHERE group_id = #{group} AND code_id = #{code}")
    Integer codeDeleted(@Param("group") String group, @Param("code") String code);

    @Insert("INSERT INTO tb_common_codes (group_id, code_id, code_name, sort_order, is_active) VALUES (#{group}, #{code}, #{name}, #{order}, #{active})")
    void insertCode(@Param("group") String group, @Param("code") String code, @Param("name") String name,
                    @Param("order") int order, @Param("active") int active);

    @Update("UPDATE tb_common_codes SET code_name = #{name}, sort_order = #{order}, is_active = #{active}, is_deleted = 0 "
            + "WHERE group_id = #{group} AND code_id = #{code}")
    int updateCode(@Param("group") String group, @Param("code") String code, @Param("name") String name,
                   @Param("order") int order, @Param("active") int active);

    @Update("UPDATE tb_common_codes SET is_deleted = 1 WHERE group_id = #{group} AND code_id = #{code} AND is_deleted = 0")
    int deleteCode(@Param("group") String group, @Param("code") String code);

    // --- roles -----------------------------------------------------------------------------------

    @Select("SELECT r.role_id, r.role_name, r.description, "
            + "(SELECT COUNT(*) FROM tb_user_roles ur WHERE ur.role_id = r.role_id) AS user_count, "
            + "(SELECT COUNT(*) FROM tb_role_menus rm WHERE rm.role_id = r.role_id) AS menu_count "
            + "FROM tb_roles r ORDER BY r.role_id")
    List<Map<String, Object>> roles();

    @Select("SELECT COUNT(*) FROM tb_roles WHERE role_id = #{id}")
    int roleExists(@Param("id") String id);

    @Insert("INSERT INTO tb_roles (role_id, role_name, description) VALUES (#{id}, #{name}, #{description})")
    void insertRole(@Param("id") String id, @Param("name") String name, @Param("description") String description);

    @Update("UPDATE tb_roles SET role_name = #{name}, description = #{description} WHERE role_id = #{id}")
    void updateRole(@Param("id") String id, @Param("name") String name, @Param("description") String description);

    @Select("SELECT COUNT(*) FROM tb_user_roles WHERE role_id = #{id}")
    int roleUsers(@Param("id") String id);

    @Delete("DELETE FROM tb_role_menus WHERE role_id = #{id}")
    void deleteRoleMenus(@Param("id") String id);

    @Delete("DELETE FROM tb_roles WHERE role_id = #{id}")
    void deleteRole(@Param("id") String id);

    @Select("SELECT menu_id FROM tb_role_menus WHERE role_id = #{id} AND can_read = 1")
    List<String> roleMenus(@Param("id") String id);

    @Insert("INSERT INTO tb_role_menus (role_id, menu_id, can_read, can_write, can_delete) VALUES (#{role}, #{menu}, 1, 0, 0)")
    void grantMenu(@Param("role") String role, @Param("menu") String menu);

    @Select("SELECT menu_id, parent_id FROM tb_menus WHERE is_deleted = 0")
    List<Map<String, Object>> menuParents();

    // --- users -----------------------------------------------------------------------------------

    @Select("<script>SELECT u.user_id, u.user_name, u.email, u.status, u.last_login_at, u.created_at, u.locked_until FROM tb_users u WHERE 1 = 1 "
            + "<if test='userId != null'>AND LOWER(u.user_id) LIKE CONCAT('%', LOWER(#{userId}), '%')</if> "
            + "<if test='name != null'>AND LOWER(u.user_name) LIKE CONCAT('%', LOWER(#{name}), '%')</if> "
            + "<if test='status != null'>AND u.status = #{status}</if> "
            + "<if test='role != null'>AND EXISTS (SELECT 1 FROM tb_user_roles x WHERE x.user_id = u.user_id AND x.role_id = #{role})</if> "
            + "ORDER BY u.user_id LIMIT 1000</script>")
    List<Map<String, Object>> users(@Param("userId") String userId, @Param("name") String name,
                                    @Param("status") String status, @Param("role") String role);

    @Select("SELECT user_id, role_id FROM tb_user_roles")
    List<Map<String, Object>> allUserRoles();

    @Select("<script>SELECT role_id FROM tb_roles WHERE role_id IN "
            + "<foreach collection='ids' item='i' open='(' separator=',' close=')'>#{i}</foreach></script>")
    List<String> knownRoles(@Param("ids") List<String> ids);

    @Update("UPDATE tb_users SET user_name = #{name}, status = #{status}, email = #{email} WHERE user_id = #{id}")
    void updateUser(@Param("id") String id, @Param("name") String name, @Param("status") String status, @Param("email") String email);

    @Delete("DELETE FROM tb_user_roles WHERE user_id = #{id}")
    void deleteUserRoles(@Param("id") String id);

    @Delete("DELETE FROM tb_user_agreements WHERE user_id = #{id}")
    void deleteUserAgreements(@Param("id") String id);

    @Delete("DELETE FROM tb_users WHERE user_id = #{id}")
    void deleteUser(@Param("id") String id);

    @Update("UPDATE tb_users SET status = #{status} WHERE user_id = #{id}")
    int setStatus(@Param("id") String id, @Param("status") String status);

    @Update("UPDATE tb_users SET locked_until = NULL, login_fail_count = 0 WHERE user_id = #{id}")
    int unlock(@Param("id") String id);

    /** Active administrators other than the given users: a change must leave at least one. */
    @Select("<script>SELECT COUNT(*) FROM tb_users u JOIN tb_user_roles r ON r.user_id = u.user_id "
            + "WHERE u.status = 'ACTIVE' AND r.role_id = 'R_ADMIN' AND u.user_id NOT IN "
            + "<foreach collection='ids' item='i' open='(' separator=',' close=')'>#{i}</foreach></script>")
    int otherActiveAdmins(@Param("ids") List<String> ids);

    @Insert("INSERT INTO tb_privacy_access_logs (operator_id, target_user_id, action_type, action_reason, action_at) "
            + "VALUES (#{operator}, #{target}, #{action}, #{reason}, #{now})")
    void privacyLog(@Param("operator") String operator, @Param("target") String target, @Param("action") String action,
                    @Param("reason") String reason, @Param("now") LocalDateTime now);

    // --- menus -----------------------------------------------------------------------------------

    @Select("SELECT dict_key, lang_code, dict_value FROM tb_dictionaries WHERE dict_key LIKE 'menu.%'")
    List<Map<String, Object>> menuNames();

    @Select("SELECT menu_id, parent_id, menu_name, program_id, sort_order, is_active FROM tb_menus WHERE is_deleted = 0 ORDER BY sort_order, menu_id")
    List<Map<String, Object>> menus();

    @Select("SELECT program_id FROM tb_menus WHERE menu_id = #{id} AND is_deleted = 0")
    List<String> menuProgram(@Param("id") String id);

    @Select("SELECT COUNT(*) FROM tb_menus WHERE menu_id = #{id} AND is_deleted = 0")
    int menuLive(@Param("id") String id);

    @Select("SELECT COUNT(*) FROM tb_menus WHERE menu_id = #{id}")
    int menuAny(@Param("id") String id);

    @Select("SELECT parent_id FROM tb_menus WHERE menu_id = #{id}")
    String menuParent(@Param("id") String id);

    @Insert("INSERT INTO tb_menus (menu_id, parent_id, menu_name, program_id, sort_order, is_active) VALUES (#{id}, #{parent}, #{key}, #{program}, #{order}, #{active})")
    void insertMenu(@Param("id") String id, @Param("parent") String parent, @Param("key") String key,
                    @Param("program") String program, @Param("order") int order, @Param("active") int active);

    @Insert("INSERT INTO tb_role_menus (role_id, menu_id, can_read, can_write, can_delete) VALUES ('R_ADMIN', #{id}, 1, 1, 1)")
    void grantAdmin(@Param("id") String id);

    @Update("UPDATE tb_menus SET parent_id = #{parent}, program_id = #{program}, sort_order = #{order}, is_active = #{active} WHERE menu_id = #{id}")
    void updateMenu(@Param("id") String id, @Param("parent") String parent, @Param("program") String program,
                    @Param("order") int order, @Param("active") int active);

    @Insert("INSERT INTO tb_dictionaries (dict_key, lang_code, dict_value) VALUES (#{key}, #{lang}, #{value}) "
            + "ON DUPLICATE KEY UPDATE dict_value = #{value}")
    void putDictionary(@Param("key") String key, @Param("lang") String lang, @Param("value") String value);

    @Select("SELECT COUNT(*) FROM tb_menus WHERE parent_id = #{id} AND is_deleted = 0")
    int menuChildren(@Param("id") String id);

    @Update("UPDATE tb_menus SET is_deleted = 1 WHERE menu_id = #{id} AND is_deleted = 0")
    int deleteMenu(@Param("id") String id);

    @Delete("DELETE FROM tb_role_menus WHERE menu_id = #{id}")
    void deleteMenuGrants(@Param("id") String id);

    @Select("<script>SELECT menu_id FROM tb_menus WHERE is_deleted = 0 AND "
            + "<if test='parent != null'>parent_id = #{parent}</if><if test='parent == null'>parent_id IS NULL</if> "
            + "ORDER BY sort_order, menu_id</script>")
    List<String> siblings(@Param("parent") String parent);

    @Update("UPDATE tb_menus SET sort_order = #{order} WHERE menu_id = #{id}")
    void setOrder(@Param("id") String id, @Param("order") int order);
}
