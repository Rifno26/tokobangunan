package com.tokobangunan.backend.service;

import com.tokobangunan.backend.dto.ApiDtos.CreateOrderRequest;
import com.tokobangunan.backend.dto.ApiDtos.OrderDto;
import com.tokobangunan.backend.dto.ApiDtos.OrderItemDto;
import com.tokobangunan.backend.dto.ApiDtos.UpdateOrderStatusRequest;
import com.tokobangunan.backend.entity.Cart;
import com.tokobangunan.backend.entity.Order;
import com.tokobangunan.backend.entity.OrderItem;
import com.tokobangunan.backend.entity.Product;
import com.tokobangunan.backend.entity.ShippingRate;
import com.tokobangunan.backend.entity.StockMovement;
import com.tokobangunan.backend.entity.User;
import com.tokobangunan.backend.exception.ApiException;
import com.tokobangunan.backend.repository.CartRepository;
import com.tokobangunan.backend.repository.OrderRepository;
import com.tokobangunan.backend.repository.ProductRepository;
import com.tokobangunan.backend.repository.ShippingRateRepository;
import com.tokobangunan.backend.repository.StockMovementRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.security.SecureRandom;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

@Service
public class OrderService {
    private static final SecureRandom RANDOM = new SecureRandom();

    private final OrderRepository orders;
    private final CartRepository carts;
    private final ProductRepository products;
    private final ShippingRateRepository shippingRates;
    private final StockMovementRepository movements;

    public OrderService(
            OrderRepository orders,
            CartRepository carts,
            ProductRepository products,
            ShippingRateRepository shippingRates,
            StockMovementRepository movements
    ) {
        this.orders = orders;
        this.carts = carts;
        this.products = products;
        this.shippingRates = shippingRates;
        this.movements = movements;
    }

    @Transactional
    public OrderDto createOrder(User user, CreateOrderRequest request) {
        List<Cart> cartItems = carts.findByUserIdOrderByUpdatedAtDesc(user.getId());
        if (cartItems.isEmpty()) {
            throw ApiException.badRequest("Keranjang masih kosong.");
        }

        List<Product> lockedProducts = new ArrayList<>();
        BigDecimal subtotal = BigDecimal.ZERO;
        for (Cart cart : cartItems) {
            Product product = products.findByIdForUpdate(cart.getProduct().getId())
                    .orElseThrow(() -> ApiException.notFound("Produk di keranjang tidak ditemukan."));
            if (!product.getIsActive() || cart.getQuantity() > product.getStock()) {
                throw ApiException.badRequest("Stok atau ketersediaan produk berubah. Periksa kembali keranjang.");
            }
            lockedProducts.add(product);
            subtotal = subtotal.add(product.getPrice().multiply(BigDecimal.valueOf(cart.getQuantity())));
        }

        Order.DeliveryMethod deliveryMethod;
        try {
            deliveryMethod = Order.DeliveryMethod.valueOf(request.deliveryMethod().trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw ApiException.badRequest("Metode pengiriman harus PICKUP atau DELIVERY.");
        }

        ShippingRate shippingRate = null;
        BigDecimal shippingFee = BigDecimal.ZERO;
        if (deliveryMethod == Order.DeliveryMethod.DELIVERY) {
            if (request.shippingRateId() == null) {
                throw ApiException.badRequest("Area pengiriman wajib dipilih.");
            }
            if (request.shippingAddress() == null || request.shippingAddress().trim().length() < 10) {
                throw ApiException.badRequest("Alamat pengiriman minimal 10 karakter.");
            }
            shippingRate = shippingRates.findById(request.shippingRateId())
                    .filter(ShippingRate::getIsActive)
                    .orElseThrow(() -> ApiException.badRequest("Area pengiriman tidak tersedia."));
            BigDecimal freeShippingLimit = shippingRate.getMinOrderFreeShipping();
            if (freeShippingLimit == null || subtotal.compareTo(freeShippingLimit) < 0) {
                shippingFee = shippingRate.getFlatFee();
            }
        }

        Order order = new Order();
        order.setOrderCode(generateOrderCode());
        order.setUser(user);
        order.setDeliveryMethod(deliveryMethod);
        order.setShippingRate(shippingRate);
        order.setRecipientName(request.recipientName().trim());
        order.setRecipientPhone(request.recipientPhone().trim());
        order.setShippingAddress(deliveryMethod == Order.DeliveryMethod.DELIVERY
                ? request.shippingAddress().trim() : null);
        order.setNotes(trimToNull(request.notes()));
        order.setSubtotal(subtotal);
        order.setShippingFee(shippingFee);
        order.setTotalAmount(subtotal.add(shippingFee));

        for (int index = 0; index < cartItems.size(); index++) {
            Cart cart = cartItems.get(index);
            Product product = lockedProducts.get(index);
            OrderItem item = new OrderItem();
            item.setOrder(order);
            item.setProduct(product);
            item.setProductName(product.getName());
            item.setProductSku(product.getSku());
            item.setUnit(product.getUnit());
            item.setUnitPrice(product.getPrice());
            item.setQuantity(cart.getQuantity());
            item.setLineTotal(product.getPrice().multiply(BigDecimal.valueOf(cart.getQuantity())));
            order.getItems().add(item);
        }

        order = orders.save(order);
        for (int index = 0; index < cartItems.size(); index++) {
            Cart cart = cartItems.get(index);
            Product product = lockedProducts.get(index);
            int before = product.getStock();
            product.setStock(before - cart.getQuantity());
            movements.save(createMovement(
                    product, StockMovement.MovementType.OUT, -cart.getQuantity(),
                    before, product.getStock(), StockMovement.ReferenceType.ORDER,
                    order.getId(), "Pesanan " + order.getOrderCode(), null
            ));
        }
        carts.deleteAll(cartItems);
        return toOrderDto(order);
    }

    @Transactional(readOnly = true)
    public List<OrderDto> listMyOrders(User user) {
        return orders.findByUserIdOrderByCreatedAtDesc(user.getId()).stream().map(OrderService::toOrderDto).toList();
    }

    @Transactional(readOnly = true)
    public OrderDto getOrderDetail(User user, Long id) {
        Order order = orders.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> ApiException.notFound("Pesanan tidak ditemukan."));
        return toOrderDto(order);
    }

    @Transactional
    public OrderDto cancelMyOrder(User user, Long id) {
        Order order = orders.findByIdAndUserId(id, user.getId())
                .orElseThrow(() -> ApiException.notFound("Pesanan tidak ditemukan."));
        return cancelOrder(order, user);
    }

    @Transactional(readOnly = true)
    public List<OrderDto> listAdminOrders(String statusFilter, String query) {
        Order.Status status = null;
        if (statusFilter != null && !statusFilter.isBlank()) {
            try {
                status = Order.Status.valueOf(statusFilter.trim().toUpperCase(Locale.ROOT));
            } catch (IllegalArgumentException exception) {
                throw ApiException.badRequest("Status pesanan tidak dikenal.");
            }
        }
        String normalizedQuery = query == null || query.isBlank() ? null : query.trim();
        return orders.searchAdmin(status, normalizedQuery).stream().map(OrderService::toOrderDto).toList();
    }

    @Transactional
    public OrderDto updateOrderStatus(Long id, UpdateOrderStatusRequest request, User admin) {
        Order order = orders.findById(id).orElseThrow(() -> ApiException.notFound("Pesanan tidak ditemukan."));
        Order.Status next;
        try {
            next = Order.Status.valueOf(request.status().trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw ApiException.badRequest("Status pesanan tidak dikenal.");
        }

        if (!allowedNextStatuses(order).contains(next.name())) {
            throw ApiException.badRequest("Perubahan status pesanan tidak diizinkan.");
        }
        if (next == Order.Status.CANCELLED) {
            return cancelOrder(order, admin);
        }
        order.setStatus(next);
        return toOrderDto(orders.save(order));
    }

    public static OrderDto toOrderDto(Order order) {
        ShippingRate rate = order.getShippingRate();
        List<OrderItemDto> items = order.getItems().stream().map(item -> new OrderItemDto(
                item.getId(), item.getProduct().getId(), item.getProductName(), item.getProductSku(),
                item.getUnit(), item.getUnitPrice(), item.getQuantity(), item.getLineTotal()
        )).toList();
        return new OrderDto(
                order.getId(), order.getOrderCode(), order.getUser().getId(), order.getUser().getFullName(),
                order.getUser().getEmail(), order.getDeliveryMethod().name(),
                rate == null ? null : rate.getId(), rate == null ? null : rate.getAreaName(),
                rate == null ? null : rate.getEstimatedDays(), order.getRecipientName(),
                order.getRecipientPhone(), order.getShippingAddress(), order.getNotes(),
                order.getSubtotal(), order.getShippingFee(), order.getTotalAmount(), order.getStatus().name(),
                allowedNextStatuses(order), items, order.getCreatedAt(), order.getUpdatedAt()
        );
    }

    public static List<String> allowedNextStatuses(Order order) {
        return switch (order.getStatus()) {
            case PENDING -> List.of("CONFIRMED", "CANCELLED");
            case CONFIRMED -> List.of("PROCESSING", "CANCELLED");
            case PROCESSING -> order.getDeliveryMethod() == Order.DeliveryMethod.PICKUP
                    ? List.of("READY_FOR_PICKUP", "CANCELLED")
                    : List.of("SHIPPED", "CANCELLED");
            case READY_FOR_PICKUP -> List.of("COMPLETED", "CANCELLED");
            case SHIPPED -> List.of("COMPLETED");
            case COMPLETED, CANCELLED -> List.of();
        };
    }

    private OrderDto cancelOrder(Order order, User actor) {
        if (!allowedNextStatuses(order).contains(Order.Status.CANCELLED.name())) {
            throw ApiException.badRequest("Pesanan tidak dapat dibatalkan pada status ini.");
        }
        for (OrderItem item : order.getItems()) {
            Product product = products.findByIdForUpdate(item.getProduct().getId())
                    .orElseThrow(() -> ApiException.notFound("Produk pesanan tidak ditemukan."));
            int before = product.getStock();
            int after;
            try {
                after = Math.addExact(before, item.getQuantity());
            } catch (ArithmeticException exception) {
                throw ApiException.conflict("Stok tidak dapat dipulihkan karena batas maksimum terlampaui.");
            }
            product.setStock(after);
            movements.save(createMovement(
                    product, StockMovement.MovementType.IN, item.getQuantity(), before, after,
                    StockMovement.ReferenceType.ORDER_CANCEL, order.getId(),
                    "Pembatalan pesanan " + order.getOrderCode(), actor
            ));
        }
        order.setStatus(Order.Status.CANCELLED);
        return toOrderDto(orders.save(order));
    }

    private static StockMovement createMovement(
            Product product,
            StockMovement.MovementType type,
            int change,
            int before,
            int after,
            StockMovement.ReferenceType referenceType,
            Long referenceId,
            String note,
            User actor
    ) {
        StockMovement movement = new StockMovement();
        movement.setProduct(product);
        movement.setMovementType(type);
        movement.setQuantityChange(change);
        movement.setStockBefore(before);
        movement.setStockAfter(after);
        movement.setReferenceType(referenceType);
        movement.setReferenceId(referenceId);
        movement.setNote(note);
        movement.setCreatedBy(actor);
        return movement;
    }

    private static String generateOrderCode() {
        int suffix = RANDOM.nextInt(1_000_000);
        return "BM" + LocalDate.now().format(DateTimeFormatter.BASIC_ISO_DATE)
                + String.format(Locale.ROOT, "%06d", suffix);
    }

    private static String trimToNull(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.trim();
    }
}
