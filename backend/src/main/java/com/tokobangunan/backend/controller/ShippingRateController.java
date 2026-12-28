package com.tokobangunan.backend.controller;

import com.tokobangunan.backend.dto.ApiDtos.*;
import com.tokobangunan.backend.service.CatalogService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/shipping-rates")
public class ShippingRateController {

    private final CatalogService catalogService;

    public ShippingRateController(CatalogService catalogService) {
        this.catalogService = catalogService;
    }

    @GetMapping
    public ResponseEntity<ApiResponse<List<ShippingRateDto>>> listActive() {
        return ResponseEntity.ok(ApiResponse.ok(catalogService.listActiveShippingRates()));
    }
}
