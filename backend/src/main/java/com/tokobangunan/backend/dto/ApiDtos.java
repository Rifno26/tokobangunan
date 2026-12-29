package com.tokobangunan.backend.dto;

import jakarta.validation.constraints.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.util.List;

public final class ApiDtos {
    private ApiDtos() {}

    public record ApiResponse<T>(boolean success, String message, T data) {
        public static <T> ApiResponse<T> ok(String message, T data) {
            return new ApiResponse<>(true, message, data);
        }
        public static <T> ApiResponse<T> ok(T data) {
            return new ApiResponse<>(true, "OK", data);
        }
    }

    // ---- Auth & User ----
    public record RegisterRequest(
            @NotBlank(message = "Nama lengkap wajib diisi") @Size(max = 120) String fullName,
            @NotBlank(message = "Email wajib diisi") @Email(message = "Format email tidak valid") @Size(max = 150) String email,
            @NotBlank(message = "Password wajib diisi") @Size(min = 8, max = 72, message = "Password minimal 8 karakter") String password,
            @Size(max = 30) String phone,
            String address
    ) {}

    public record LoginRequest(
            @NotBlank(message = "Email wajib diisi") @Email(message = "Format email tidak valid") String email,
            @NotBlank(message = "Password wajib diisi") String password
    ) {}

    public record UpdateProfileRequest(
            @NotBlank(message = "Nama lengkap wajib diisi") @Size(max = 120) String fullName,
            @Size(max = 30) String phone,
            String address
    ) {}

    public record UpdateUserRoleRequest(
            @NotBlank(message = "Role wajib diisi") String role
    ) {}

    public record UserDto(
            Long id,
            String fullName,
            String email,
            String phone,
            String address,
            String role,
            LocalDateTime createdAt
    ) {}

    public record AuthResponse(String token, UserDto user) {}

    // ---- Category ----
    public record CategoryRequest(
            @NotBlank(message = "Nama kategori wajib diisi") @Size(max = 100) String name,
            @Size(max = 120) String slug,
            String description
    ) {}

    public record CategoryDto(
            Long id,
            String name,
            String slug,
            String description,
            LocalDateTime createdAt
    ) {}

    // ---- Product ----
    public record ProductRequest(
            @NotNull(message = "Kategori wajib dipilih") Long categoryId,
            @NotBlank(message = "SKU wajib diisi") @Size(max = 60) String sku,
            @NotBlank(message = "Nama produk wajib diisi") @Size(max = 180) String name,
            @Size(max = 200) String slug,
            String description,
            @NotBlank(message = "Satuan wajib diisi") @Size(max = 40) String unit,
            @NotNull(message = "Harga wajib diisi") @DecimalMin(value = "0.01", message = "Harga harus lebih dari 0") BigDecimal price,
            @DecimalMin(value = "0.00", message = "Berat tidak boleh negatif") BigDecimal weightKg,
            @NotNull(message = "Stok awal wajib diisi") @Min(value = 0, message = "Stok tidak boleh negatif") Integer stock,
            @Size(max = 500) String imageUrl,
            Boolean isActive
    ) {}

    public record ProductDto(
            Long id,
            Long categoryId,
            String categoryName,
            String categorySlug,
            String sku,
            String name,
            String slug,
            String description,
            String unit,
            BigDecimal price,
            BigDecimal weightKg,
            Integer stock,
            String imageUrl,
            Boolean isActive,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {}

    // ---- Cart ----
    public record CartAddRequest(
            @NotNull(message = "Produk wajib dipilih") Long productId,
            @NotNull(message = "Jumlah wajib diisi") @Min(value = 1, message = "Jumlah minimal 1") Integer quantity
    ) {}

    public record CartUpdateRequest(
            @NotNull(message = "Jumlah wajib diisi") @Min(value = 1, message = "Jumlah minimal 1") Integer quantity
    ) {}

    public record CartItemDto(
            Long id,
            Long productId,
            String sku,
            String productName,
            String categoryName,
            String unit,
            BigDecimal unitPrice,
            BigDecimal weightKg,
            Integer availableStock,
            Boolean productActive,
            String imageUrl,
            Integer quantity,
            BigDecimal lineTotal
    ) {}

    public record CartSummaryDto(
            List<CartItemDto> items,
            Integer totalItems,
            BigDecimal subtotal,
            BigDecimal totalWeightKg
    ) {}

    // ---- Shipping Rate ----
    public record ShippingRateRequest(
            @NotBlank(message = "Nama area wajib diisi") @Size(max = 120) String areaName,
            @Size(max = 120) String district,
            @NotBlank(message = "Estimasi hari wajib diisi") @Size(max = 40) String estimatedDays,
            @NotNull(message = "Tarif ongkir wajib diisi") @DecimalMin(value = "0.00", message = "Tarif tidak boleh negatif") BigDecimal flatFee,
            @DecimalMin(value = "0.00", message = "Minimal gratis ongkir tidak boleh negatif") BigDecimal minOrderFreeShipping,
            Boolean isActive
    ) {}

    public record ShippingRateDto(
            Long id,
            String areaName,
            String district,
            String estimatedDays,
            BigDecimal flatFee,
            BigDecimal minOrderFreeShipping,
            Boolean isActive
    ) {}

    // ---- Order ----
    public record CreateOrderRequest(
            @NotBlank(message = "Metode pengiriman wajib dipilih") String deliveryMethod,
            Long shippingRateId,
            @NotBlank(message = "Nama penerima wajib diisi") @Size(max = 120) String recipientName,
            @NotBlank(message = "Nomor telepon penerima wajib diisi") @Size(max = 30) String recipientPhone,
            String shippingAddress,
            String notes
    ) {}

    public record UpdateOrderStatusRequest(
            @NotBlank(message = "Status tujuan wajib diisi") String status,
            String note
    ) {}

    public record OrderItemDto(
            Long id,
            Long productId,
            String productName,
            String productSku,
            String unit,
            BigDecimal unitPrice,
            Integer quantity,
            BigDecimal lineTotal
    ) {}

    public record OrderDto(
            Long id,
            String orderCode,
            Long userId,
            String customerName,
            String customerEmail,
            String deliveryMethod,
            Long shippingRateId,
            String shippingAreaName,
            String shippingEstimatedDays,
            String recipientName,
            String recipientPhone,
            String shippingAddress,
            String notes,
            BigDecimal subtotal,
            BigDecimal shippingFee,
            BigDecimal totalAmount,
            String status,
            List<String> allowedNextStatuses,
            List<OrderItemDto> items,
            LocalDateTime createdAt,
            LocalDateTime updatedAt
    ) {}

    // ---- Stock Movement ----
    public record StockAdjustRequest(
            @NotNull(message = "Produk wajib dipilih") Long productId,
            @NotBlank(message = "Tipe mutasi wajib diisi (IN, OUT, ADJUSTMENT)") String movementType,
            @NotNull(message = "Nilai perubahan/stok wajib diisi") Integer quantity,
            @Size(max = 255) String note
    ) {}

    public record StockMovementDto(
            Long id,
            Long productId,
            String productSku,
            String productName,
            String unit,
            String movementType,
            Integer quantityChange,
            Integer stockBefore,
            Integer stockAfter,
            String referenceType,
            Long referenceId,
            String note,
            String createdByName,
            LocalDateTime createdAt
    ) {}

    // ---- Dashboard ----
    public record DashboardDto(
            long totalCategories,
            long activeProducts,
            long lowStockProducts,
            long totalCustomers,
            long pendingOrders,
            long activeOrders,
            long completedOrders,
            BigDecimal completedRevenue,
            List<OrderDto> recentOrders
    ) {}
}
