package com.tokobangunan.backend.service;

import com.tokobangunan.backend.dto.ApiDtos.CategoryDto;
import com.tokobangunan.backend.dto.ApiDtos.ProductDto;
import com.tokobangunan.backend.dto.ApiDtos.ShippingRateDto;
import com.tokobangunan.backend.entity.Category;
import com.tokobangunan.backend.entity.Product;
import com.tokobangunan.backend.entity.ShippingRate;
import com.tokobangunan.backend.exception.ApiException;
import com.tokobangunan.backend.repository.CategoryRepository;
import com.tokobangunan.backend.repository.ProductRepository;
import com.tokobangunan.backend.repository.ShippingRateRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.util.Comparator;
import java.util.List;
import java.util.Locale;

@Service
@Transactional(readOnly = true)
public class CatalogService {
    private final CategoryRepository categories;
    private final ProductRepository products;
    private final ShippingRateRepository shippingRates;

    public CatalogService(
            CategoryRepository categories,
            ProductRepository products,
            ShippingRateRepository shippingRates
    ) {
        this.categories = categories;
        this.products = products;
        this.shippingRates = shippingRates;
    }

    public List<CategoryDto> listCategories() {
        return categories.findAllByOrderByNameAsc().stream().map(CatalogService::toCategoryDto).toList();
    }

    public List<ProductDto> searchProducts(
            String query,
            Long categoryId,
            BigDecimal minPrice,
            BigDecimal maxPrice,
            boolean inStock,
            String sort,
            boolean includeInactive
    ) {
        if (minPrice != null && maxPrice != null && minPrice.compareTo(maxPrice) > 0) {
            throw ApiException.badRequest("Harga minimum tidak boleh lebih besar dari harga maksimum.");
        }
        String normalizedQuery = query == null || query.isBlank() ? null : query.trim();
        List<Product> results = products.search(
                normalizedQuery, categoryId, minPrice, maxPrice, inStock, includeInactive
        );
        results.sort(comparatorFor(sort));
        return results.stream().map(CatalogService::toProductDto).toList();
    }

    public ProductDto getProductDetail(Long id, boolean includeInactive) {
        Product product = products.findById(id).orElseThrow(() -> ApiException.notFound("Produk tidak ditemukan."));
        if (!includeInactive && !product.getIsActive()) {
            throw ApiException.notFound("Produk tidak ditemukan.");
        }
        return toProductDto(product);
    }

    public List<ShippingRateDto> listActiveShippingRates() {
        return shippingRates.findByIsActiveTrueOrderByAreaNameAsc().stream()
                .map(CatalogService::toShippingRateDto).toList();
    }

    public static CategoryDto toCategoryDto(Category category) {
        return new CategoryDto(category.getId(), category.getName(), category.getSlug(),
                category.getDescription(), category.getCreatedAt());
    }

    public static ProductDto toProductDto(Product product) {
        Category category = product.getCategory();
        return new ProductDto(
                product.getId(), category.getId(), category.getName(), category.getSlug(),
                product.getSku(), product.getName(), product.getSlug(), product.getDescription(),
                product.getUnit(), product.getPrice(), product.getWeightKg(), product.getStock(),
                product.getImageUrl(), product.getIsActive(), product.getCreatedAt(), product.getUpdatedAt()
        );
    }

    public static ShippingRateDto toShippingRateDto(ShippingRate rate) {
        return new ShippingRateDto(rate.getId(), rate.getAreaName(), rate.getDistrict(),
                rate.getEstimatedDays(), rate.getFlatFee(), rate.getMinOrderFreeShipping(), rate.getIsActive());
    }

    private static Comparator<Product> comparatorFor(String sort) {
        String normalized = sort == null ? "newest" : sort.trim().toLowerCase(Locale.ROOT);
        return switch (normalized) {
            case "price-asc", "price_asc" -> Comparator.comparing(Product::getPrice);
            case "price-desc", "price_desc" -> Comparator.comparing(Product::getPrice).reversed();
            case "name-asc", "name_asc" -> Comparator.comparing(Product::getName, String.CASE_INSENSITIVE_ORDER);
            case "newest" -> Comparator.comparing(Product::getCreatedAt,
                    Comparator.nullsLast(Comparator.reverseOrder()));
            default -> throw ApiException.badRequest("Urutan produk tidak dikenal.");
        };
    }
}
