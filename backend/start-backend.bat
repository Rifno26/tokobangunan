@echo off
title BangunMart Backend (Spring Boot :8081)
echo ============================================
echo   Menjalankan BangunMart Spring Boot :8081
echo ============================================
cd /d "%~dp0backend"
if not exist "pom.xml" (
    echo [ERROR] Folder backend\pom.xml tidak ditemukan.
    pause
    exit /b 1
)
where mvn >nul 2>nul
if %errorlevel% neq 0 (
    echo [ERROR] Maven (mvn) tidak ditemukan di PATH.
    echo Instal Apache Maven atau jalankan BackendApplication.java dari IDE.
    pause
    exit /b 1
)
mvn spring-boot:run
pause
