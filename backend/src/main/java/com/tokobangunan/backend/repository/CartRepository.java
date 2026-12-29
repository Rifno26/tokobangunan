package com.tokobangunan.backend.repository;

import com.tokobangunan.backend.entity.Cart;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface CartRepository extends JpaRepository<Cart, Long> {
    List<Cart> findByUserIdOrderByUpdatedAtDesc(Long userId);
    Optional<Cart> findByUserIdAndProductId(Long userId, Long productId);
    boolean existsByProductId(Long productId);
    void deleteByUserId(Long userId);
}
