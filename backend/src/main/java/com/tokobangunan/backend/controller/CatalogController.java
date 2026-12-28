package com.tokobangunan.backend.controller;

import com.tokobangunan.backend.dto.ApiDtos.*;
import com.tokobangunan.backend.service.CatalogService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;

@RestController
@RequestMapping("/api")
public class CatalogController {

    private final CatalogService catalogService;

    public CatalogController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping("/categories")
    public ResponseEntity<ApiResponse<List<CategoryDto>>> categories() {
        return ResponseEntity.ok(ApiResponse.ok(catalogService.listCategories()));
    }

    @GetMapping("/products")
    public ResponseEntity<ApiResponse<List<ProductDto>>> products(
            @RequestParam(required = false) String q,
            @RequestParam(required = false) Long categoryId,
            @RequestParam(required = false) BigDecimal minPrice,
            @RequestParam(required = false) BigDecimal maxPrice,
            @RequestParam(defaultValue = "false") boolean inStock,
            @RequestParam(defaultValue = "newest") String sort
    ) {
        return ResponseEntity.ok(ApiResponse.ok(
                catalogService.searchProducts(q, categoryId, minPrice, maxPrice, inStock, sort, false)
        ));
    }

    @GetMapping("/products/{id}")
    public ResponseEntity<ApiResponse<ProductDto>> productDetail(@PathVariable Long id) {
        return ResponseEntity.ok(ApiResponse.ok(catalogService.getProductDetail(id, false)));
    }
}
