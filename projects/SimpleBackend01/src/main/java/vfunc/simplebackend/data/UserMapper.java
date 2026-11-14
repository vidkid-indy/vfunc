// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.data;

import java.time.LocalDateTime;
import java.util.List;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

/** Accounts. Every value is bound with #{...}; no SQL text is built from input. */
@Mapper
public interface UserMapper {

    /** A row of tb_users. */
    class UserRow {
        public String userId;
        public String passwordHash;
        public String userName;
        public String status;
        public String email;
        public int loginFailCount;
        public LocalDateTime lockedUntil;
    }

    @Select("SELECT user_id, password_hash, user_name, status, email, login_fail_count, locked_until "
            + "FROM tb_users WHERE user_id = #{id}")
    UserRow find(@Param("id") String id);

    @Select("SELECT role_id FROM tb_user_roles WHERE user_id = #{id} ORDER BY role_id")
    List<String> roles(@Param("id") String id);

    @Insert("INSERT INTO tb_users (user_id, password_hash, user_name, status, email, created_at) "
            + "VALUES (#{id}, #{hash}, #{name}, #{status}, #{email}, #{now})")
    void insert(@Param("id") String id, @Param("hash") String hash, @Param("name") String name,
                @Param("status") String status, @Param("email") String email, @Param("now") LocalDateTime now);

    @Insert("INSERT INTO tb_user_roles (user_id, role_id) VALUES (#{id}, #{role})")
    void addRole(@Param("id") String id, @Param("role") String role);

    @Insert("INSERT INTO tb_user_agreements (user_id, agree_type, agree_yn, agree_version, agreed_at) "
            + "VALUES (#{id}, #{type}, #{yn}, #{version}, #{now})")
    void addAgreement(@Param("id") String id, @Param("type") String type, @Param("yn") String yn,
                      @Param("version") String version, @Param("now") LocalDateTime now);

    @Update("UPDATE tb_users SET login_fail_count = #{count}, locked_until = #{until} WHERE user_id = #{id}")
    void setFailures(@Param("id") String id, @Param("count") int count, @Param("until") LocalDateTime until);

    @Update("UPDATE tb_users SET login_fail_count = 0, locked_until = NULL, last_login_at = #{now} WHERE user_id = #{id}")
    void loginOk(@Param("id") String id, @Param("now") LocalDateTime now);

    @Update("UPDATE tb_users SET user_name = #{name}, email = #{email} WHERE user_id = #{id}")
    void profile(@Param("id") String id, @Param("name") String name, @Param("email") String email);

    @Update("UPDATE tb_users SET password_hash = #{hash}, login_fail_count = 0, locked_until = NULL WHERE user_id = #{id}")
    void password(@Param("id") String id, @Param("hash") String hash);
}
