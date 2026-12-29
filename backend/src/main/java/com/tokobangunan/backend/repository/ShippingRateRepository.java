package com.tokobangunan.backend.repository;

import com.tokobangunan.backend.entity.ShippingRate;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ShippingRateRepository extends JpaRepository<ShippingRate, Long> {
    List<ShippingRate> findByIsActiveTrueOrderByAreaNameAsc();
    List<ShippingRate> findAllByOrderByAreaNameAsc();
    boolean existsByAreaNameIgnoreCase(String areaName);
    boolean existsByAreaNameIgnoreCaseAndIdNot(String areaName, Long id);
}
