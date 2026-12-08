package com.yuddy.luoning.repository;

import java.time.Instant;
import java.util.List;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.transaction.annotation.Transactional;

import com.yuddy.luoning.entity.Role;
import com.yuddy.luoning.entity.User;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    // Moi request co token deu goi: CHI lay 2 cot can thiet (khoa? doi mat khau luc nao?), khong tai ca User
    @Query("select u.locked as locked, u.passwordChangedAt as passwordChangedAt, u.lastActiveAt as lastActiveAt "
            + "from User u where u.id = :id")
    Optional<SessionView> findSessionView(@Param("id") Long id);

    interface SessionView {
        Boolean getLocked();

        Instant getPasswordChangedAt();

        Instant getLastActiveAt();
    }

    // 1 cau UPDATE 1 cot, khong tai User len. @Transactional: bo loc bao mat chay ngoai moi transaction cua service
    @Transactional
    @Modifying
    @Query("update User u set u.lastActiveAt = :now where u.id = :id")
    int touchLastActive(@Param("id") Long id, @Param("now") Instant now);

    Page<User> findAllBy(Pageable pageable);

    Page<User> findByRole(Role role, Pageable pageable);

    // Chi lay id (khong tai ca User): dung de gui thong bao cho moi admin dang hoat dong
    @Query("select u.id from User u where u.role = :role and u.locked = false")
    List<Long> findActiveIdsByRole(@Param("role") Role role);

    // Admin tim nguoi dung theo ten hoac email (khong phan biet hoa thuong), co the kem loc vai tro.
    // pattern da co san "%...%" va da escape ky tu dac biet o service
    @Query("""
            select u from User u
            where (:role is null or u.role = :role)
              and (lower(u.email) like :pattern escape '!' or lower(u.fullName) like :pattern escape '!')
            """)
    Page<User> search(@Param("role") Role role, @Param("pattern") String pattern, Pageable pageable);

}
