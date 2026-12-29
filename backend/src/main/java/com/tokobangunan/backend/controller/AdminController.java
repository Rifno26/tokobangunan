package com.tokobangunan.backend.controller;

import com.tokobangunan.backend.dto.ApiDtos.*;
import com.tokobangunan.backend.entity.User;
import com.tokobangunan.backend.service.AdminService;
import com.tokobangunan.backend.service.AuthService;
import com.tokobangunan.backend.service.CatalogService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/admin")
public class AdminController {

    private final AuthService authService;
    private final AdminService adminService;
    private final CatalogService catalogService;

    public AdminController(AuthService authService, AdminService adminService, CatalogService catalogService) {
        this.authService = authService;
        this.adminService = adminService;
        this.catalogService = catalogService;
    }

    @GetMapping("/dashboard")
    public ResponseEntity<ApiResponse<DashboardDto>> dashboard(
            @RequestHeader(value = "Authorization", required = false) String auth
    ) {
        authService.requireAdmin(auth);
        return ResponseEntity.ok(ApiResponse.ok(adminService.getDashboard()));
    }

    // ---- Categories ----
    @GetMapping("/categories")
    public ResponseEntity<ApiResponse<List<CategoryDto>>> listCategories(
            @RequestHeader(value = "Authorization", required = false) String auth
    ) {
        authService.requireAdmin(auth);
        return ResponseEntity.ok(ApiResponse.ok(catalogService.listCategories()));
    }

    @PostMapping("/categories")
    public ResponseEntity<ApiResponse<CategoryDto>> createCategory(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @Valid @RequestBody CategoryRequest req
    ) {
        authService.requireAdmin(auth);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Kategori ditambahkan.", adminService.createCategory(req)));
    }

    @PutMapping("/categories/{id}")
    public ResponseEntity<ApiResponse<CategoryDto>> updateCategory(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable Long id,
            @Valid @RequestBody CategoryRequest req
    ) {
        authService.requireAdmin(auth);
        return ResponseEntity.ok(ApiResponse.ok("Kategori diperbarui.", adminService.updateCategory(id, req)));
    }

    @DeleteMapping("/categories/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteCategory(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable Long id
    ) {
        authService.requireAdmin(auth);
        adminService.deleteCategory(id);
        return ResponseEntity.ok(ApiResponse.ok("Kategori dihapus.", null));
    }

    // ---- Products ----
    @GetMapping("/products")
    public ResponseEntity<ApiResponse<List<ProductDto>>> listProducts(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(defaultValue = "newest") String sort
    ) {
        authService.requireAdmin(auth);
        return ResponseEntity.ok(ApiResponse.ok(
                catalogService.searchProducts(q, categoryId, null, null, false, sort, true)
        ));
    }

    @PostMapping("/products")
    public ResponseEntity<ApiResponse<ProductDto>> createProduct(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @Valid @RequestBody ProductRequest req
    ) {
        User admin = authService.requireAdmin(auth);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Produk ditambahkan.", adminService.createProduct(req, admin)));
    }

    @PutMapping("/products/{id}")
    public ResponseEntity<ApiResponse<ProductDto>> updateProduct(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable Long id,
            @Valid @RequestBody ProductRequest req
    ) {
        User admin = authService.requireAdmin(auth);
        return ResponseEntity.ok(ApiResponse.ok("Produk diperbarui.", adminService.updateProduct(id, req, admin)));
    }

    @DeleteMapping("/products/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteProduct(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable Long id
    ) {
        authService.requireAdmin(auth);
        adminService.deleteProduct(id);
        return ResponseEntity.ok(ApiResponse.ok("Produk dihapus.", null));
    }

    // ---- Shipping Rates ----
    @GetMapping("/shipping-rates")
    public ResponseEntity<ApiResponse<List<ShippingRateDto>>> listShippingRates(
            @RequestHeader(value = "Authorization", required = false) String auth
    ) {
        authService.requireAdmin(auth);
        return ResponseEntity.ok(ApiResponse.ok(adminService.listAllShippingRates()));
    }

    @PostMapping("/shipping-rates")
    public ResponseEntity<ApiResponse<ShippingRateDto>> createShippingRate(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @Valid @RequestBody ShippingRateRequest req
    ) {
        authService.requireAdmin(auth);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Tarif ongkir ditambahkan.", adminService.createShippingRate(req)));
    }

    @PutMapping("/shipping-rates/{id}")
    public ResponseEntity<ApiResponse<ShippingRateDto>> updateShippingRate(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable Long id,
            @Valid @RequestBody ShippingRateRequest req
    ) {
        authService.requireAdmin(auth);
        return ResponseEntity.ok(ApiResponse.ok("Tarif ongkir diperbarui.", adminService.updateShippingRate(id, req)));
    }

    @DeleteMapping("/shipping-rates/{id}")
    public ResponseEntity<ApiResponse<Void>> deleteShippingRate(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable Long id
    ) {
        authService.requireAdmin(auth);
        adminService.deleteShippingRate(id);
        return ResponseEntity.ok(ApiResponse.ok("Tarif ongkir dihapus.", null));
    }

    // ---- Orders ----
    @GetMapping("/orders")
    public ResponseEntity<ApiResponse<List<OrderDto>>> listOrders(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @RequestParam(required = false) String status,
            @RequestParam(required = false) String q
    ) {
        authService.requireAdmin(auth);
        return ResponseEntity.ok(ApiResponse.ok(adminService.listOrders(status, q)));
    }

    @PatchMapping("/orders/{id}/status")
    public ResponseEntity<ApiResponse<OrderDto>> updateOrderStatus(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable Long id,
            @Valid @RequestBody UpdateOrderStatusRequest req
    ) {
        User admin = authService.requireAdmin(auth);
        return ResponseEntity.ok(ApiResponse.ok("Status pesanan diperbarui.", adminService.updateOrderStatus(id, req, admin)));
    }

    // ---- Stock Movements ----
    @GetMapping("/stock-movements")
    public ResponseEntity<ApiResponse<List<StockMovementDto>>> listStockMovements(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @RequestParam(required = false) Long productId
    ) {
        authService.requireAdmin(auth);
        return ResponseEntity.ok(ApiResponse.ok(adminService.listStockMovements(productId)));
    }

    @PostMapping("/stock/adjust")
    public ResponseEntity<ApiResponse<StockMovementDto>> adjustStock(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @Valid @RequestBody StockAdjustRequest req
    ) {
        User admin = authService.requireAdmin(auth);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Mutasi stok dicatat.", adminService.adjustStock(req, admin)));
    }

    // ---- Users ----
    @GetMapping("/users")
    public ResponseEntity<ApiResponse<List<UserDto>>> listUsers(
            @RequestHeader(value = "Authorization", required = false) String auth
    ) {
        authService.requireAdmin(auth);
        return ResponseEntity.ok(ApiResponse.ok(adminService.listUsers()));
    }

    @PatchMapping("/users/{id}/role")
    public ResponseEntity<ApiResponse<UserDto>> updateUserRole(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable Long id,
            @Valid @RequestBody UpdateUserRoleRequest req
    ) {
        User admin = authService.requireAdmin(auth);
        return ResponseEntity.ok(ApiResponse.ok("Peran pengguna diperbarui.", adminService.updateUserRole(id, req, admin)));
    }
}
