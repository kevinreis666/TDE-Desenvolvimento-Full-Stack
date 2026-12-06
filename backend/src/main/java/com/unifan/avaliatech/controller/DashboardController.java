package com.unifan.avaliatech.controller;

import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.unifan.avaliatech.dto.DashboardDtos.DashboardResponse;
import com.unifan.avaliatech.security.AuthenticatedUser;
import com.unifan.avaliatech.service.DashboardService;

@RestController
@RequestMapping("/api/dashboard")
public class DashboardController {

    private final DashboardService dashboardService;

    public DashboardController(DashboardService dashboardService) {
        this.dashboardService = dashboardService;
    }

    @GetMapping
    public ResponseEntity<DashboardResponse> obterDashboard(@AuthenticationPrincipal AuthenticatedUser currentUser) {
        return ResponseEntity.ok(dashboardService.obterVisaoGeral(currentUser));
    }
}
