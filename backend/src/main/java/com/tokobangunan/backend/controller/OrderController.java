package com.tokobangunan.backend.controller;

import com.tokobangunan.backend.dto.ApiDtos.*;
import com.tokobangunan.backend.entity.User;
import com.tokobangunan.backend.service.AuthService;
import com.tokobangunan.backend.service.OrderService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/orders")
public class OrderController {

    private final AuthService authService;
    private final OrderService orderService;

    public OrderController(AuthService authService, OrderService orderService) {
        this.authService = authService;
        this.orderService = orderService;
    }

    @PostMapping
    public ResponseEntity<ApiResponse<OrderDto>> createOrder(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @Valid @RequestBody CreateOrderRequest req
    ) {
        User user = authService.requireUser(auth);
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(ApiResponse.ok("Pesanan berhasil dibuat.", orderService.createOrder(user, req)));
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<OrderDto>>> listMyOrders(
            @RequestHeader(value = "Authorization", required = false) String auth
    ) {
        User user = authService.requireUser(auth);
        return ResponseEntity.ok(ApiResponse.ok(orderService.listMyOrders(user)));
    }

    @GetMapping("/{id}")
    public ResponseEntity<ApiResponse<OrderDto>> detail(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable Long id
    ) {
        User user = authService.requireUser(auth);
        return ResponseEntity.ok(ApiResponse.ok(orderService.getOrderDetail(user, id)));
    }

    @PostMapping("/{id}/cancel")
    public ResponseEntity<ApiResponse<OrderDto>> cancel(
            @RequestHeader(value = "Authorization", required = false) String auth,
            @PathVariable Long id
    ) {
        User user = authService.requireUser(auth);
        return ResponseEntity.ok(ApiResponse.ok("Pesanan berhasil dibatalkan.", orderService.cancelMyOrder(user, id)));
    }
}
