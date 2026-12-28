package com.tokobangunan.backend.controller;

import com.tokobangunan.backend.dto.ApiDtos.*;
import com.tokobangunan.backend.entity.User;
import com.tokobangunan.backend.service.AuthService;
import com.tokobangunan.backend.service.CartService;
import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/cart")
public class CartController {

    private final AuthService authService;
    private final CartService cartService;

    public CartController(AuthService authService, CartService cartService) {
        this.authService = authService;
        this.cartService = cartService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<CartSummaryDto>> getCart(
            @RequestHeader(value = "Authorization", required = false) String auth
    ) {
        User user = authService.requireUser(auth);
        return ResponseEntity.ok(ApiResponse.ok(cartService.getCart(user)));
    }

    @PostMapping
    public ResponseEntity<ApiResponse<CartSummaryDto>> addItem(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @Valid @RequestBody CartAddRequest req
    ) {
        User user = authService.requireUser(auth);
        return ResponseEntity.ok(ApiResponse.ok("Produk ditambahkan ke keranjang.", cartService.addItem(user, req)));
    }

    @PutMapping("/{itemId}")
    public ResponseEntity<ApiResponse<CartSummaryDto>> updateItem(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable Long itemId,
            @Valid @RequestBody CartUpdateRequest req
    ) {
        User user = authService.requireUser(auth);
        return ResponseEntity.ok(ApiResponse.ok("Jumlah item diperbarui.", cartService.updateItem(user, itemId, req)));
    }

    @DeleteMapping("/{itemId}")
    public ResponseEntity<ApiResponse<CartSummaryDto>> removeItem(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable Long itemId
    ) {
        User user = authService.requireUser(auth);
        return ResponseEntity.ok(ApiResponse.ok("Item dihapus dari keranjang.", cartService.removeItem(user, itemId)));
    }

    @DeleteMapping
    public ResponseEntity<ApiResponse<CartSummaryDto>> clearCart(
            @RequestHeader(value = "Authorization", required = false) String auth
    ) {
        User user = authService.requireUser(auth);
        return ResponseEntity.ok(ApiResponse.ok("Keranjang dikosongkan.", cartService.clearCart(user)));
    }
}
