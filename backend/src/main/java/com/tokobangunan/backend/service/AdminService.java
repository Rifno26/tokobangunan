package com.tokobangunan.backend.service;

import com.tokobangunan.backend.dto.ApiDtos.CategoryDto;
import com.tokobangunan.backend.dto.ApiDtos.CategoryRequest;
import com.tokobangunan.backend.dto.ApiDtos.DashboardDto;
import com.tokobangunan.backend.dto.ApiDtos.OrderDto;
import com.tokobangunan.backend.dto.ApiDtos.ProductDto;
import com.tokobangunan.backend.dto.ApiDtos.ProductRequest;
import com.tokobangunan.backend.dto.ApiDtos.ShippingRateDto;
import com.tokobangunan.backend.dto.ApiDtos.ShippingRateRequest;
import com.tokobangunan.backend.dto.ApiDtos.StockAdjustRequest;
import com.tokobangunan.backend.dto.ApiDtos.StockMovementDto;
import com.tokobangunan.backend.dto.ApiDtos.UpdateOrderStatusRequest;
import com.tokobangunan.backend.dto.ApiDtos.UpdateUserRoleRequest;
import com.tokobangunan.backend.dto.ApiDtos.UserDto;
import com.tokobangunan.backend.entity.Category;
import com.tokobangunan.backend.entity.Order;
import com.tokobangunan.backend.entity.Product;
import com.tokobangunan.backend.entity.ShippingRate;
import com.tokobangunan.backend.entity.StockMovement;
import com.tokobangunan.backend.entity.User;
import com.tokobangunan.backend.exception.ApiException;
import com.tokobangunan.backend.repository.CartRepository;
import com.tokobangunan.backend.repository.CategoryRepository;
import com.tokobangunan.backend.repository.OrderItemRepository;
import com.tokobangunan.backend.repository.OrderRepository;
import com.tokobangunan.backend.repository.ProductRepository;
import com.tokobangunan.backend.repository.ShippingRateRepository;
import com.tokobangunan.backend.repository.StockMovementRepository;
import com.tokobangunan.backend.repository.UserRepository;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.math.BigDecimal;
import java.text.Normalizer;
import java.util.List;
import java.util.Locale;

@Service
public class AdminService {
    private static final int LOW_STOCK_THRESHOLD = 5;

    private final CategoryRepository categories;
    private final ProductRepository products;
    private final ShippingRateRepository shippingRates;
    private final OrderRepository orders;
    private final OrderItemRepository orderItems;
    private final CartRepository carts;
    private final StockMovementRepository movements;
    private final UserRepository users;
    private final OrderService orderService;

    public AdminService(
            CategoryRepository categories,
            ProductRepository products,
            ShippingRateRepository shippingRates,
            OrderRepository orders,
            OrderItemRepository orderItems,
            CartRepository carts,
            StockMovementRepository movements,
            UserRepository users,
            OrderService orderService
    ) {
        this.categories = categories;
        this.products = products;
        this.shippingRates = shippingRates;
        this.orders = orders;
        this.orderItems = orderItems;
        this.carts = carts;
        this.movements = movements;
        this.users = users;
        this.orderService = orderService;
    }

    @Transactional(readOnly = true)
    public DashboardDto getDashboard() {
        long pending = orders.countByStatus(Order.Status.PENDING);
        long active = orders.countByStatus(Order.Status.CONFIRMED)
                + orders.countByStatus(Order.Status.PROCESSING)
                + orders.countByStatus(Order.Status.READY_FOR_PICKUP)
                + orders.countByStatus(Order.Status.SHIPPED);
        List<OrderDto> recentOrders = orders.findTop10ByOrderByCreatedAtDesc().stream()
                .map(OrderService::toOrderDto).toList();
        return new DashboardDto(
                categories.count(), products.countByIsActiveTrue(),
                products.countByIsActiveTrueAndStockLessThanEqual(LOW_STOCK_THRESHOLD),
                users.countByRole(User.Role.CUSTOMER), pending, active,
                orders.countByStatus(Order.Status.COMPLETED), orders.sumCompletedRevenue(), recentOrders
        );
    }

    @Transactional
    public CategoryDto createCategory(CategoryRequest request) {
        Category category = new Category();
        category.setName(request.name().trim());
        category.setSlug(uniqueCategorySlug(request.slug(), request.name(), null));
        category.setDescription(trimToNull(request.description()));
        return CatalogService.toCategoryDto(categories.save(category));
    }

    @Transactional
    public CategoryDto updateCategory(Long id, CategoryRequest request) {
        Category category = categories.findById(id).orElseThrow(() -> ApiException.notFound("Kategori tidak ditemukan."));
        category.setName(request.name().trim());
        category.setSlug(uniqueCategorySlug(request.slug(), request.name(), id));
        category.setDescription(trimToNull(request.description()));
        return CatalogService.toCategoryDto(categories.save(category));
    }

    @Transactional
    public void deleteCategory(Long id) {
        Category category = categories.findById(id).orElseThrow(() -> ApiException.notFound("Kategori tidak ditemukan."));
        if (products.existsByCategoryId(id)) {
            throw ApiException.conflict("Kategori masih digunakan oleh produk.");
        }
        categories.delete(category);
    }

    @Transactional
    public ProductDto createProduct(ProductRequest request, User admin) {
        if (products.existsBySkuIgnoreCase(request.sku().trim())) {
            throw ApiException.conflict("SKU produk sudah digunakan.");
        }
        Product product = new Product();
        applyProductRequest(product, request, null);
        product = products.save(product);
        if (product.getStock() > 0) {
            movements.save(createMovement(product, product.getStock(), 0, product.getStock(),
                    StockMovement.MovementType.IN, StockMovement.ReferenceType.INITIAL,
                    "Stok awal produk", admin));
        }
        return CatalogService.toProductDto(product);
    }

    @Transactional
    public ProductDto updateProduct(Long id, ProductRequest request, User admin) {
        Product product = products.findByIdForUpdate(id)
                .orElseThrow(() -> ApiException.notFound("Produk tidak ditemukan."));
        if (products.existsBySkuIgnoreCaseAndIdNot(request.sku().trim(), id)) {
            throw ApiException.conflict("SKU produk sudah digunakan.");
        }
        int previousStock = product.getStock();
        applyProductRequest(product, request, id);
        product = products.save(product);
        int stockChange = product.getStock() - previousStock;
        if (stockChange != 0) {
            movements.save(createMovement(product, stockChange, previousStock, product.getStock(),
                    StockMovement.MovementType.ADJUSTMENT, StockMovement.ReferenceType.MANUAL,
                    "Penyesuaian stok saat memperbarui produk", admin));
        }
        return CatalogService.toProductDto(product);
    }

    @Transactional
    public void deleteProduct(Long id) {
        Product product = products.findById(id).orElseThrow(() -> ApiException.notFound("Produk tidak ditemukan."));
        if (orderItems.existsByProductId(id) || carts.existsByProductId(id)) {
            throw ApiException.conflict("Produk masih digunakan oleh pesanan atau keranjang.");
        }
        products.delete(product);
    }

    @Transactional(readOnly = true)
    public List<ShippingRateDto> listAllShippingRates() {
        return shippingRates.findAllByOrderByAreaNameAsc().stream()
                .map(CatalogService::toShippingRateDto).toList();
    }

    @Transactional
    public ShippingRateDto createShippingRate(ShippingRateRequest request) {
        String areaName = request.areaName().trim();
        if (shippingRates.existsByAreaNameIgnoreCase(areaName)) {
            throw ApiException.conflict("Nama area pengiriman sudah digunakan.");
        }
        ShippingRate rate = new ShippingRate();
        applyShippingRequest(rate, request);
        return CatalogService.toShippingRateDto(shippingRates.save(rate));
    }

    @Transactional
    public ShippingRateDto updateShippingRate(Long id, ShippingRateRequest request) {
        ShippingRate rate = shippingRates.findById(id)
                .orElseThrow(() -> ApiException.notFound("Tarif pengiriman tidak ditemukan."));
        String areaName = request.areaName().trim();
        if (shippingRates.existsByAreaNameIgnoreCaseAndIdNot(areaName, id)) {
            throw ApiException.conflict("Nama area pengiriman sudah digunakan.");
        }
        applyShippingRequest(rate, request);
        return CatalogService.toShippingRateDto(shippingRates.save(rate));
    }

    @Transactional
    public void deleteShippingRate(Long id) {
        ShippingRate rate = shippingRates.findById(id)
                .orElseThrow(() -> ApiException.notFound("Tarif pengiriman tidak ditemukan."));
        shippingRates.delete(rate);
    }

    @Transactional(readOnly = true)
    public List<OrderDto> listOrders(String status, String query) {
        return orderService.listAdminOrders(status, query);
    }

    @Transactional
    public OrderDto updateOrderStatus(Long id, UpdateOrderStatusRequest request, User admin) {
        return orderService.updateOrderStatus(id, request, admin);
    }

    @Transactional(readOnly = true)
    public List<StockMovementDto> listStockMovements(Long productId) {
        List<StockMovement> result = productId == null
                ? movements.findTop200ByOrderByCreatedAtDesc()
                : movements.findByProductIdOrderByCreatedAtDesc(productId);
        return result.stream().map(AdminService::toMovementDto).toList();
    }

    @Transactional
    public StockMovementDto adjustStock(StockAdjustRequest request, User admin) {
        Product product = products.findByIdForUpdate(request.productId())
                .orElseThrow(() -> ApiException.notFound("Produk tidak ditemukan."));
        String typeText = request.movementType().trim().toUpperCase(Locale.ROOT);
        StockMovement.MovementType type;
        try {
            type = StockMovement.MovementType.valueOf(typeText);
        } catch (IllegalArgumentException exception) {
            throw ApiException.badRequest("Tipe mutasi harus IN, OUT, atau ADJUSTMENT.");
        }

        int before = product.getStock();
        int change;
        if (type == StockMovement.MovementType.IN) {
            if (request.quantity() <= 0) {
                throw ApiException.badRequest("Jumlah stok masuk harus lebih dari 0.");
            }
            change = request.quantity();
        } else if (type == StockMovement.MovementType.OUT) {
            if (request.quantity() <= 0) {
                throw ApiException.badRequest("Jumlah stok keluar harus lebih dari 0.");
            }
            change = -request.quantity();
        } else {
            if (request.quantity() < 0) {
                throw ApiException.badRequest("Jumlah penyesuaian tidak boleh negatif.");
            }
            change = request.quantity() - before;
        }

        int after;
        try {
            after = Math.addExact(before, change);
        } catch (ArithmeticException exception) {
            throw ApiException.badRequest("Jumlah stok melewati batas yang diizinkan.");
        }
        if (after < 0) {
            throw ApiException.badRequest("Stok tidak boleh menjadi negatif.");
        }
        if (change == 0) {
            throw ApiException.badRequest("Penyesuaian tidak mengubah jumlah stok.");
        }

        product.setStock(after);
        StockMovement movement = movements.save(createMovement(
                product, change, before, after, type, StockMovement.ReferenceType.MANUAL,
                trimToNull(request.note()), admin
        ));
        return toMovementDto(movement);
    }

    @Transactional(readOnly = true)
    public List<UserDto> listUsers() {
        return users.findAll(Sort.by(Sort.Direction.DESC, "createdAt")).stream()
                .map(AuthService::toUserDto).toList();
    }

    @Transactional
    public UserDto updateUserRole(Long id, UpdateUserRoleRequest request, User admin) {
        User target = users.findById(id).orElseThrow(() -> ApiException.notFound("Pengguna tidak ditemukan."));
        User.Role role;
        try {
            role = User.Role.valueOf(request.role().trim().toUpperCase(Locale.ROOT));
        } catch (IllegalArgumentException exception) {
            throw ApiException.badRequest("Peran pengguna harus CUSTOMER atau ADMIN.");
        }
        if (target.getId().equals(admin.getId()) && role != User.Role.ADMIN) {
            throw ApiException.badRequest("Administrator tidak dapat mengubah perannya sendiri.");
        }
        target.setRole(role);
        return AuthService.toUserDto(users.save(target));
    }

    private void applyProductRequest(Product product, ProductRequest request, Long currentId) {
        Category category = categories.findById(request.categoryId())
                .orElseThrow(() -> ApiException.notFound("Kategori tidak ditemukan."));
        String sku = request.sku().trim();
        String slug = uniqueProductSlug(request.slug(), request.name(), currentId);
        if (products.existsBySlugAndIdNot(slug, currentId == null ? -1L : currentId)) {
            throw ApiException.conflict("Slug produk sudah digunakan.");
        }
        product.setCategory(category);
        product.setSku(sku);
        product.setName(request.name().trim());
        product.setSlug(slug);
        product.setDescription(trimToNull(request.description()));
        product.setUnit(request.unit().trim());
        product.setPrice(request.price());
        product.setWeightKg(request.weightKg() == null ? BigDecimal.ZERO : request.weightKg());
        product.setStock(request.stock());
        product.setImageUrl(trimToNull(request.imageUrl()));
        product.setIsActive(request.isActive() == null
                ? product.getIsActive() == null || product.getIsActive()
                : request.isActive());
    }

    private void applyShippingRequest(ShippingRate rate, ShippingRateRequest request) {
        rate.setAreaName(request.areaName().trim());
        rate.setDistrict(trimToNull(request.district()));
        rate.setEstimatedDays(request.estimatedDays().trim());
        rate.setFlatFee(request.flatFee());
        rate.setMinOrderFreeShipping(request.minOrderFreeShipping());
        rate.setIsActive(request.isActive() == null
                ? rate.getIsActive() == null || rate.getIsActive()
                : request.isActive());
    }

    private String uniqueCategorySlug(String requestedSlug, String name, Long currentId) {
        String base = slugify(requestedSlug == null || requestedSlug.isBlank() ? name : requestedSlug);
        String candidate = base;
        int suffix = 2;
        while (categories.findBySlug(candidate).filter(existing -> !existing.getId().equals(currentId)).isPresent()) {
            candidate = base + "-" + suffix++;
        }
        return candidate;
    }

    private String uniqueProductSlug(String requestedSlug, String name, Long currentId) {
        String base = slugify(requestedSlug == null || requestedSlug.isBlank() ? name : requestedSlug);
        String candidate = base;
        int suffix = 2;
        while (products.existsBySlugAndIdNot(candidate, currentId == null ? -1L : currentId)) {
            candidate = base + "-" + suffix++;
        }
        return candidate;
    }

    private static String slugify(String value) {
        String normalized = Normalizer.normalize(value.trim().toLowerCase(Locale.ROOT), Normalizer.Form.NFD)
                .replaceAll("\\p{M}", "");
        String slug = normalized.replaceAll("[^a-z0-9]+", "-").replaceAll("(^-|-$)", "");
        if (slug.isBlank()) {
            throw ApiException.badRequest("Nama untuk slug tidak valid.");
        }
        return slug;
    }

    private static StockMovement createMovement(
            Product product, int change, int before, int after,
            StockMovement.MovementType type, StockMovement.ReferenceType reference,
            String note, User admin
    ) {
        StockMovement movement = new StockMovement();
        movement.setProduct(product);
        movement.setQuantityChange(change);
        movement.setStockBefore(before);
        movement.setStockAfter(after);
        movement.setMovementType(type);
        movement.setReferenceType(reference);
        movement.setNote(note);
        movement.setCreatedBy(admin);
        return movement;
    }

    private static StockMovementDto toMovementDto(StockMovement movement) {
        Product product = movement.getProduct();
        return new StockMovementDto(
                movement.getId(), product.getId(), product.getSku(), product.getName(), product.getUnit(),
                movement.getMovementType().name(), movement.getQuantityChange(), movement.getStockBefore(),
                movement.getStockAfter(), movement.getReferenceType().name(), movement.getReferenceId(),
                movement.getNote(), movement.getCreatedBy() == null ? null : movement.getCreatedBy().getFullName(),
                movement.getCreatedAt()
        );
    }

    private static String trimToNull(String value) {
        return value == null || value.isBlank() ? null : value.trim();
    }
}
