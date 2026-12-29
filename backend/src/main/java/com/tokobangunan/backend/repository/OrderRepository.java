package com.tokobangunan.backend.repository;

import com.tokobangunan.backend.entity.Order;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;

public interface OrderRepository extends JpaRepository<Order, Long> {
    List<Order> findByUserIdOrderByCreatedAtDesc(Long userId);
    List<Order> findTop10ByOrderByCreatedAtDesc();
    Optional<Order> findByIdAndUserId(Long id, Long userId);
    long countByStatus(Order.Status status);

    @Query("""
        SELECT o FROM Order o
        WHERE (:status IS NULL OR o.status = :status)
          AND (:q IS NULL OR LOWER(o.orderCode) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(o.recipientName) LIKE LOWER(CONCAT('%', :q, '%'))
               OR LOWER(o.user.email) LIKE LOWER(CONCAT('%', :q, '%')))
        ORDER BY o.createdAt DESC
    """)
    List<Order> searchAdmin(@Param("status") Order.Status status, @Param("q") String q);

    @Query("SELECT COALESCE(SUM(o.totalAmount), 0) FROM Order o WHERE o.status = 'COMPLETED'")
    BigDecimal sumCompletedRevenue();
}
