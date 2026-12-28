package com.tokobangunan.backend.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;

@Entity
@Table(name = "shipping_rates")
public class ShippingRate {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "area_name", nullable = false, unique = true, length = 120)
    private String areaName;

    @Column(name = "district", length = 120)
    private String district;

    @Column(name = "estimated_days", nullable = false, length = 40)
    private String estimatedDays = "1-2 hari";

    @Column(name = "flat_fee", nullable = false, precision = 12, scale = 2)
    private BigDecimal flatFee = BigDecimal.ZERO;

    @Column(name = "min_order_free_shipping", precision = 12, scale = 2)
    private BigDecimal minOrderFreeShipping;

    @Column(name = "is_active", nullable = false)
    private Boolean isActive = true;

    @Column(name = "created_at", nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @Column(name = "updated_at", nullable = false)
    private LocalDateTime updatedAt;

    @PrePersist
    protected void onCreate() {
        LocalDateTime now = LocalDateTime.now();
        this.createdAt = now;
        this.updatedAt = now;
    }

    @PreUpdate
    protected void onUpdate() {
        this.updatedAt = LocalDateTime.now();
    }

    public Long getId() { return id; }
    public void setId(Long id) { this.id = id; }
    public String getAreaName() { return areaName; }
    public void setAreaName(String areaName) { this.areaName = areaName; }
    public String getDistrict() { return district; }
    public void setDistrict(String district) { this.district = district; }
    public String getEstimatedDays() { return estimatedDays; }
    public void setEstimatedDays(String estimatedDays) { this.estimatedDays = estimatedDays; }
    public BigDecimal getFlatFee() { return flatFee; }
    public void setFlatFee(BigDecimal flatFee) { this.flatFee = flatFee; }
    public BigDecimal getMinOrderFreeShipping() { return minOrderFreeShipping; }
    public void setMinOrderFreeShipping(BigDecimal minOrderFreeShipping) { this.minOrderFreeShipping = minOrderFreeShipping; }
    public Boolean getIsActive() { return isActive; }
    public void setIsActive(Boolean isActive) { this.isActive = isActive; }
    public LocalDateTime getCreatedAt() { return createdAt; }
    public LocalDateTime getUpdatedAt() { return updatedAt; }
}
