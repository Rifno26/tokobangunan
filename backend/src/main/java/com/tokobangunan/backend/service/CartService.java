package com.tokobangunan.backend.service;

import com.tokobangunan.backend.dto.ApiDtos.CartAddRequest;
import com.tokobangunan.backend.dto.ApiDtos.CartItemDto;
import com.tokobangunan.backend.dto.ApiDtos.CartSummaryDto;
import com.tokobangunan.backend.dto.ApiDtos.CartUpdateRequest;
import com.tokobangunan.backend.entity.Cart;
import com.tokobangunan.backend.entity.Product;
import com.tokobangunan.backend.entity.User;
import com.tokobangunan.backend.exception.ApiException;
import com.tokobangunan.backend.repository.CartRepository;
import com.tokobangunan.backend.repository.ProductRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.List;

@Service
public class CartService {
    private final CartRepository carts;
    private final ProductRepository products;

    public CartService(CartRepository carts, ProductRepository products) {
        this.carts = carts;
        this.products = products;
    }

    @Transactional(readOnly = true)
    public CartSummaryDto getCart(User user) {
        return toSummary(carts.findByUserIdOrderByUpdatedAtDesc(user.getId()));
    }

    @Transactional
    public CartSummaryDto addItem(User user, CartAddRequest request) {
        Product product = products.findById(request.productId())
                .orElseThrow(() -> ApiException.notFound("Produk tidak ditemukan."));
        ensureAvailable(product);

        Cart cart = carts.findByUserIdAndProductId(user.getId(), product.getId()).orElseGet(() -> {
            Cart newCart = new Cart();
            newCart.setUser(user);
            newCart.setProduct(product);
            newCart.setQuantity(0);
            return newCart;
        });
        int nextQuantity = Math.addExact(cart.getQuantity(), request.quantity());
        if (nextQuantity > product.getStock()) {
            throw ApiException.badRequest("Jumlah melebihi stok yang tersedia.");
        }
        cart.setQuantity(nextQuantity);
        carts.save(cart);
        return getCart(user);
    }

    @Transactional
    public CartSummaryDto updateItem(User user, Long itemId, CartUpdateRequest request) {
        Cart cart = ownedCart(user, itemId);
        ensureAvailable(cart.getProduct());
        if (request.quantity() > cart.getProduct().getStock()) {
            throw ApiException.badRequest("Jumlah melebihi stok yang tersedia.");
        }
        cart.setQuantity(request.quantity());
        carts.save(cart);
        return getCart(user);
    }

    @Transactional
    public CartSummaryDto removeItem(User user, Long itemId) {
        carts.delete(ownedCart(user, itemId));
        return getCart(user);
    }

    @Transactional
    public CartSummaryDto clearCart(User user) {
        carts.deleteByUserId(user.getId());
        return new CartSummaryDto(List.of(), 0, BigDecimal.ZERO, BigDecimal.ZERO);
    }

    private Cart ownedCart(User user, Long itemId) {
        Cart cart = carts.findById(itemId).orElseThrow(() -> ApiException.notFound("Item keranjang tidak ditemukan."));
        if (!cart.getUser().getId().equals(user.getId())) {
            throw ApiException.notFound("Item keranjang tidak ditemukan.");
        }
        return cart;
    }

    private static void ensureAvailable(Product product) {
        if (!product.getIsActive()) {
            throw ApiException.badRequest("Produk sudah tidak tersedia.");
        }
        if (product.getStock() <= 0) {
            throw ApiException.badRequest("Stok produk sedang habis.");
        }
    }

    private static CartSummaryDto toSummary(List<Cart> carts) {
        List<CartItemDto> items = carts.stream().map(cart -> {
            Product product = cart.getProduct();
            BigDecimal lineTotal = product.getPrice().multiply(BigDecimal.valueOf(cart.getQuantity()));
            return new CartItemDto(
                    cart.getId(), product.getId(), product.getSku(), product.getName(),
                    product.getCategory().getName(), product.getUnit(), product.getPrice(),
                    product.getWeightKg(), product.getStock(), product.getIsActive(),
                    product.getImageUrl(), cart.getQuantity(), lineTotal
            );
        }).toList();
        int totalItems = items.stream().mapToInt(CartItemDto::quantity).sum();
        BigDecimal subtotal = items.stream().map(CartItemDto::lineTotal)
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        BigDecimal weight = items.stream()
                .map(item -> item.weightKg().multiply(BigDecimal.valueOf(item.quantity())))
                .reduce(BigDecimal.ZERO, BigDecimal::add);
        return new CartSummaryDto(items, totalItems, subtotal, weight);
    }
}
