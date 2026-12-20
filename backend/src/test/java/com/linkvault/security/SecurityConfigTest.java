package com.linkvault.security;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.security.oauth2.core.OAuth2Error;
import org.springframework.security.oauth2.core.OAuth2ErrorCodes;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.core.OAuth2TokenValidatorResult;
import org.springframework.security.oauth2.jwt.BadJwtException;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.server.resource.authentication.JwtAuthenticationConverter;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtValidationException;
import org.springframework.test.context.bean.override.mockito.MockitoBean;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import com.linkvault.controller.BookmarkController;
import com.linkvault.service.BookmarkService;

@WebMvcTest(controllers = BookmarkController.class)
@Import(SecurityConfig.class)
@TestPropertySource(properties = {
        "linkvault.security.clerk.issuer=https://large-garfish-8966.clerk.accounts.dev",
        "linkvault.security.clerk.jwks-uri=https://large-garfish-8966.clerk.accounts.dev/.well-known/jwks.json",
        "linkvault.security.cors.allowed-origins=http://localhost:5173"
})
class SecurityConfigTest {

    private static final String ISSUER = "https://large-garfish-8966.clerk.accounts.dev";
    private static final String PRODUCTION_ISSUER = "https://clerk.linkvault.example";
    private static final String LOCAL_ORIGIN = "http://localhost:5173";

    @Autowired
    private MockMvc mockMvc;

    @Autowired
    private OAuth2TokenValidator<Jwt> clerkJwtValidator;

    @Autowired
    private JwtAuthenticationConverter jwtAuthenticationConverter;

    @MockitoBean
    private JwtDecoder jwtDecoder;

    @MockitoBean
    private BookmarkService bookmarkService;

    @Test
    void rejectsRequestsWithoutBearerToken() throws Exception {
        mockMvc.perform(get("/api/bookmarks"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(bookmarkService, jwtDecoder);
    }

    @Test
    void rejectsInvalidBearerToken() throws Exception {
        when(jwtDecoder.decode("invalid-token")).thenThrow(new BadJwtException("Invalid token."));

        mockMvc.perform(get("/api/bookmarks")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer invalid-token"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(bookmarkService);
    }

    @Test
    void rejectsBearerTokenWithReservedDevelopmentOwnerSubject() throws Exception {
        Instant now = Instant.now();
        Jwt sentinelToken = jwt(
                "sentinel-token",
                ISSUER,
                ReservedSubjects.DEVELOPMENT_OWNER,
                now.minusSeconds(60),
                now.plusSeconds(300)
        );
        when(jwtDecoder.decode("sentinel-token")).thenAnswer(invocation -> {
            OAuth2TokenValidatorResult result = clerkJwtValidator.validate(sentinelToken);
            if (result.hasErrors()) {
                throw new JwtValidationException("JWT validation failed.", result.getErrors());
            }
            return sentinelToken;
        });

        mockMvc.perform(get("/api/bookmarks")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer sentinel-token"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(bookmarkService);
    }

    @Test
    void rejectsExpiredBearerToken() throws Exception {
        OAuth2Error expiredError = new OAuth2Error(
                OAuth2ErrorCodes.INVALID_TOKEN,
                "The token has expired.",
                null
        );
        when(jwtDecoder.decode("expired-token")).thenThrow(
                new JwtValidationException("JWT validation failed.", List.of(expiredError))
        );

        mockMvc.perform(get("/api/bookmarks")
                        .header(HttpHeaders.AUTHORIZATION, "Bearer expired-token"))
                .andExpect(status().isUnauthorized());

        verifyNoInteractions(bookmarkService);
    }

    @Test
    void corsAllowsTheConfiguredLocalFrontendOriginForPreflight() throws Exception {
        mockMvc.perform(options("/api/bookmarks")
                        .header(HttpHeaders.ORIGIN, LOCAL_ORIGIN)
                        .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "GET"))
                .andExpect(status().isOk())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, LOCAL_ORIGIN));
    }

    @Test
    void validatesIssuerExpiryAndRequiredSubjectClaims() {
        Instant now = Instant.now();
        Jwt valid = jwt("valid-token", ISSUER, "user_clerk_123", now.minusSeconds(60), now.plusSeconds(300));
        Jwt expired = jwt("expired-token", ISSUER, "user_clerk_123", now.minusSeconds(600), now.minusSeconds(120));
        Jwt wrongIssuer = jwt("wrong-issuer", "https://other.example", "user_clerk_123",
                now.minusSeconds(60), now.plusSeconds(300));
        Jwt missingSubject = jwt("missing-sub", ISSUER, null, now.minusSeconds(60), now.plusSeconds(300));
        Jwt blankSubject = jwt("blank-sub", ISSUER, " ", now.minusSeconds(60), now.plusSeconds(300));
        Jwt reservedSubject = jwt(
                "reserved-sub",
                ISSUER,
                ReservedSubjects.DEVELOPMENT_OWNER,
                now.minusSeconds(60),
                now.plusSeconds(300)
        );
        Jwt missingExpiry = Jwt.withTokenValue("missing-expiry")
                .header("alg", "RS256")
                .claim("iss", ISSUER)
                .claim("sub", "user_clerk_123")
                .issuedAt(now.minusSeconds(60))
                .build();

        assertThat(clerkJwtValidator.validate(valid).hasErrors()).isFalse();
        assertThat(clerkJwtValidator.validate(expired).hasErrors()).isTrue();
        assertThat(clerkJwtValidator.validate(wrongIssuer).hasErrors()).isTrue();
        assertThat(clerkJwtValidator.validate(missingSubject).hasErrors()).isTrue();
        assertThat(clerkJwtValidator.validate(blankSubject).hasErrors()).isTrue();
        assertThat(clerkJwtValidator.validate(reservedSubject).hasErrors()).isTrue();
        assertThat(clerkJwtValidator.validate(missingExpiry).hasErrors()).isTrue();
        assertThat(clerkJwtValidator.validate(valid).hasErrors()).isFalse();
        assertThat(jwtAuthenticationConverter.convert(valid).getName()).isEqualTo("user_clerk_123");
    }

    @Test
    void rejectsDevelopmentIssuerWhenProductionIssuerIsConfigured() {
        OAuth2TokenValidator<Jwt> productionValidator = new SecurityConfig()
                .clerkJwtValidator(PRODUCTION_ISSUER);
        Instant now = Instant.now();
        Jwt developmentToken = jwt(
                "development-token",
                ISSUER,
                "user_clerk_123",
                now.minusSeconds(60),
                now.plusSeconds(300)
        );

        assertThat(productionValidator.validate(developmentToken).hasErrors()).isTrue();
    }

    private Jwt jwt(String token, String issuer, String subject, Instant issuedAt, Instant expiresAt) {
        Jwt.Builder builder = Jwt.withTokenValue(token)
                .header("alg", "RS256")
                .claim("iss", issuer)
                .issuedAt(issuedAt)
                .expiresAt(expiresAt);
        if (subject != null) {
            builder.subject(subject);
        }
        return builder.build();
    }
}
