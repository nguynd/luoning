package com.yuddy.luoning.repository;

import com.yuddy.luoning.entity.Payment;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Optional;

public interface PaymentRepository extends JpaRepository<Payment, Long> {

    // IPN: VNPay gui lai vnp_TxnRef -> tim dung don
    Optional<Payment> findByTxnRef(String txnRef);

    // Hoc vien chi xem duoc don cua chinh minh
    Optional<Payment> findByIdAndUserId(Long id, Long userId);
}
