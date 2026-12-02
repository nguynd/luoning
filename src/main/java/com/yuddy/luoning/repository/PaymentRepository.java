package com.yuddy.luoning.repository;

import com.yuddy.luoning.entity.Payment;
import jakarta.persistence.LockModeType;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    // IPN: VNPay gui lai vnp_TxnRef -> tim dung don.
    // PESSIMISTIC_WRITE = "SELECT ... FOR UPDATE": khoa dong nay toi het transaction.
    // VNPay gui 2 IPN gan nhu cung luc -> request thu 2 PHAI CHO request 1 xong, roi thay don da PAID
    // (khong co khoa: ca 2 cung thay PENDING -> ca 2 cung xu ly -> tao trung / ghi de)
    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select p from Payment p where p.txnRef = :txnRef")
    Optional<Payment> findByTxnRefForUpdate(@Param("txnRef") String txnRef);

    // Hoc vien chi xem duoc don cua chinh minh
    Optional<Payment> findByIdAndUserId(Long id, Long userId);

    // Lich su thanh toan: JOIN san khoa hoc de lay ten -> khong N+1
    @EntityGraph(attributePaths = "course")
    Page<Payment> findByUserId(Long userId, Pageable pageable);
}
