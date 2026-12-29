package com.tokobangunan.backend.service;

import com.tokobangunan.backend.dto.ApiDtos.AuthResponse;
import com.tokobangunan.backend.dto.ApiDtos.LoginRequest;
import com.tokobangunan.backend.dto.ApiDtos.RegisterRequest;
import com.tokobangunan.backend.dto.ApiDtos.UpdateProfileRequest;
import com.tokobangunan.backend.dto.ApiDtos.UserDto;
import com.tokobangunan.backend.entity.User;
import com.tokobangunan.backend.exception.ApiException;
import com.tokobangunan.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import javax.crypto.Mac;
import javax.crypto.spec.SecretKeySpec;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.Instant;
import java.util.Base64;
import java.util.Optional;

@Service
public class AuthService {
    private static final String HMAC_ALGORITHM = "HmacSHA256";

    private final UserRepository users;
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();
    private final String tokenSecret;
    private final long tokenTtlHours;

    public AuthService(
            UserRepository users,
            @Value("${bangunmart.token.secret}") String tokenSecret,
            @Value("${bangunmart.token.ttl-hours:24}") long tokenTtlHours
    ) {
        if (tokenSecret.length() < 32) {
            throw new IllegalArgumentException("Token secret harus memiliki minimal 32 karakter.");
        }
        this.users = users;
        this.tokenSecret = tokenSecret;
        this.tokenTtlHours = tokenTtlHours;
    }

    @Transactional
    public AuthResponse register(RegisterRequest request) {
        String email = request.email().trim().toLowerCase();
        if (users.existsByEmailIgnoreCase(email)) {
            throw ApiException.conflict("Email sudah digunakan.");
        }

        User user = new User();
        user.setFullName(request.fullName().trim());
        user.setEmail(email);
        user.setPasswordHash(passwordEncoder.encode(request.password()));
        user.setPhone(trimToNull(request.phone()));
        user.setAddress(trimToNull(request.address()));
        user.setRole(User.Role.CUSTOMER);
        user = users.save(user);
        return new AuthResponse(issueToken(user), toUserDto(user));
    }

    @Transactional(readOnly = true)
    public AuthResponse login(LoginRequest request) {
        User user = users.findByEmailIgnoreCase(request.email().trim())
                .filter(candidate -> passwordEncoder.matches(request.password(), candidate.getPasswordHash()))
                .orElseThrow(() -> ApiException.unauthorized("Email atau password salah."));
        return new AuthResponse(issueToken(user), toUserDto(user));
    }

    @Transactional(readOnly = true)
    public UserDto me(String authorization) {
        return toUserDto(requireUser(authorization));
    }

    @Transactional
    public UserDto updateProfile(String authorization, UpdateProfileRequest request) {
        User user = requireUser(authorization);
        user.setFullName(request.fullName().trim());
        user.setPhone(trimToNull(request.phone()));
        user.setAddress(trimToNull(request.address()));
        return toUserDto(users.save(user));
    }

    @Transactional(readOnly = true)
    public User requireUser(String authorization) {
        long userId = parseToken(authorization);
        return users.findById(userId).orElseThrow(() -> ApiException.unauthorized("Sesi pengguna tidak valid."));
    }

    @Transactional(readOnly = true)
    public User requireAdmin(String authorization) {
        User user = requireUser(authorization);
        if (user.getRole() != User.Role.ADMIN) {
            throw ApiException.forbidden("Akses administrator diperlukan.");
        }
        return user;
    }

    public static UserDto toUserDto(User user) {
        return new UserDto(
                user.getId(), user.getFullName(), user.getEmail(), user.getPhone(),
                user.getAddress(), user.getRole().name(), user.getCreatedAt()
        );
    }

    private String issueToken(User user) {
        long expiresAt = Instant.now().plusSeconds(tokenTtlHours * 3600).getEpochSecond();
        String payload = user.getId() + ":" + expiresAt;
        String encodedPayload = Base64.getUrlEncoder().withoutPadding()
                .encodeToString(payload.getBytes(StandardCharsets.UTF_8));
        return encodedPayload + "." + Base64.getUrlEncoder().withoutPadding()
                .encodeToString(sign(encodedPayload));
    }

    private long parseToken(String authorization) {
        if (authorization == null || !authorization.startsWith("Bearer ")) {
            throw ApiException.unauthorized("Token autentikasi diperlukan.");
        }

        String[] parts = authorization.substring(7).split("\\.", -1);
        if (parts.length != 2) {
            throw ApiException.unauthorized("Token autentikasi tidak valid.");
        }

        try {
            byte[] suppliedSignature = Base64.getUrlDecoder().decode(parts[1]);
            if (!MessageDigest.isEqual(sign(parts[0]), suppliedSignature)) {
                throw ApiException.unauthorized("Token autentikasi tidak valid.");
            }
            String payload = new String(Base64.getUrlDecoder().decode(parts[0]), StandardCharsets.UTF_8);
            String[] claims = payload.split(":", -1);
            long userId = Long.parseLong(claims[0]);
            long expiresAt = Long.parseLong(claims[1]);
            if (claims.length != 2 || expiresAt <= Instant.now().getEpochSecond()) {
                throw ApiException.unauthorized("Sesi telah berakhir.");
            }
            return userId;
        } catch (ApiException exception) {
            throw exception;
        } catch (RuntimeException exception) {
            throw ApiException.unauthorized("Token autentikasi tidak valid.");
        }
    }

    private byte[] sign(String value) {
        try {
            Mac mac = Mac.getInstance(HMAC_ALGORITHM);
            mac.init(new SecretKeySpec(tokenSecret.getBytes(StandardCharsets.UTF_8), HMAC_ALGORITHM));
            return mac.doFinal(value.getBytes(StandardCharsets.UTF_8));
        } catch (java.security.GeneralSecurityException exception) {
            throw new IllegalStateException("Tidak dapat memproses token autentikasi.", exception);
        }
    }

    private static String trimToNull(String value) {
        return Optional.ofNullable(value).map(String::trim).filter(text -> !text.isEmpty()).orElse(null);
    }
}
