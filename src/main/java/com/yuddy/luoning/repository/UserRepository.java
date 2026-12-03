package com.yuddy.luoning.repository;

import java.time.Instant;
import java.util.Optional;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.yuddy.luoning.entity.Role;
import com.yuddy.luoning.entity.User;

public interface UserRepository extends JpaRepository<User, Long> {

    Optional<User> findByEmail(String email);

    boolean existsByEmail(String email);

    // Moi request co token deu goi: CHI lay 2 cot can thiet (khoa? doi mat khau luc nao?), khong tai ca User
    @Query("select u.locked as locked, u.passwordChangedAt as passwordChangedAt from User u where u.id = :id")
    Optional<SessionView> findSessionView(@Param("id") Long id);

    interface SessionView {
        Boolean getLocked();

        Instant getPasswordChangedAt();
    }

    Page<User> findAllBy(Pageable pageable);

    Page<User> findByRole(Role role, Pageable pageable);

}
