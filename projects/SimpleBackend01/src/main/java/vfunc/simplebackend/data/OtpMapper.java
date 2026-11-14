// SPDX-License-Identifier: Apache-2.0
package vfunc.simplebackend.data;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;
import org.apache.ibatis.annotations.Delete;
import org.apache.ibatis.annotations.Insert;
import org.apache.ibatis.annotations.Mapper;
import org.apache.ibatis.annotations.Param;
import org.apache.ibatis.annotations.Select;
import org.apache.ibatis.annotations.Update;

/** One-time codes (only keyed hashes are stored) and the sent mail box. */
@Mapper
public interface OtpMapper {

    /** A row of tb_otp. */
    class OtpRow {
        public long otpId;
        public String codeHash;
        public int tryCount;
        public int verified;
        public LocalDateTime expiresAt;
    }

    @Delete("DELETE FROM tb_otp WHERE target = #{target}")
    void clear(@Param("target") String target);

    @Delete("DELETE FROM tb_otp WHERE expires_at < #{now}")
    void purge(@Param("now") LocalDateTime now);

    @Insert("INSERT INTO tb_otp (purpose, target, code_hash, expires_at, created_at) "
            + "VALUES ('OTP', #{target}, #{hash}, #{expires}, #{now})")
    void insert(@Param("target") String target, @Param("hash") String hash,
                @Param("expires") LocalDateTime expires, @Param("now") LocalDateTime now);

    @Select("SELECT otp_id, code_hash, try_count, verified, expires_at FROM tb_otp "
            + "WHERE target = #{target} AND verified = 0 ORDER BY otp_id DESC LIMIT 1")
    OtpRow pending(@Param("target") String target);

    @Update("UPDATE tb_otp SET try_count = try_count + 1 WHERE otp_id = #{id}")
    void addTry(@Param("id") long id);

    @Delete("DELETE FROM tb_otp WHERE otp_id = #{id}")
    void delete(@Param("id") long id);

    @Update("UPDATE tb_otp SET verified = 1, ticket_hash = #{ticket}, expires_at = #{expires} WHERE otp_id = #{id}")
    void markVerified(@Param("id") long id, @Param("ticket") String ticket, @Param("expires") LocalDateTime expires);

    /** Uses a ticket up: 1 if it was good (right target, not expired), 0 otherwise. Atomic: it works once. */
    @Delete("DELETE FROM tb_otp WHERE target = #{target} AND verified = 1 AND ticket_hash = #{ticket} AND expires_at > #{now}")
    int takeTicket(@Param("target") String target, @Param("ticket") String ticket, @Param("now") LocalDateTime now);

    @Insert("INSERT INTO tb_mail_outbox (mail_to, subject, body, created_at) VALUES (#{to}, #{subject}, #{body}, #{now})")
    void outbox(@Param("to") String to, @Param("subject") String subject, @Param("body") String body,
                @Param("now") LocalDateTime now);

    @Select("SELECT mail_to, subject, body FROM tb_mail_outbox WHERE mail_to = #{to} ORDER BY mail_id DESC LIMIT 5")
    List<Map<String, Object>> outboxFor(@Param("to") String to);
}
