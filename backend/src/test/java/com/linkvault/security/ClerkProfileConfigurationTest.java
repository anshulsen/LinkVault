package com.linkvault.security;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.context.annotation.PropertySource;
import org.springframework.core.env.StandardEnvironment;
import org.springframework.security.oauth2.core.OAuth2TokenValidator;
import org.springframework.security.oauth2.jwt.Jwt;

class ClerkProfileConfigurationTest {

    private static final String DEVELOPMENT_ISSUER = "https://large-garfish-8966.clerk.accounts.dev";
    private static final String DEVELOPMENT_JWKS_URI =
            "https://large-garfish-8966.clerk.accounts.dev/.well-known/jwks.json";

    private ApplicationContextRunner cloudContextRunner() {
        return new ApplicationContextRunner()
                .withInitializer(context -> context.getEnvironment().getPropertySources()
                        .remove(StandardEnvironment.SYSTEM_ENVIRONMENT_PROPERTY_SOURCE_NAME))
                .withUserConfiguration(CloudClerkSettingsProbe.class);
    }

    @Test
    void cloudProfileFailsWhenIssuerIsMissing() {
        cloudContextRunner()
                .withPropertyValues(
                        "CLERK_JWKS_URI=https://clerk.production.example/.well-known/jwks.json"
                )
                .run(context -> {
                    assertThat(context).hasFailed();
                    assertThat(context.getStartupFailure())
                            .hasStackTraceContaining("CLERK_ISSUER");
                });
    }

    @Test
    void cloudProfileFailsWhenJwksUriIsMissing() {
        cloudContextRunner()
                .withPropertyValues("CLERK_ISSUER=https://clerk.production.example")
                .run(context -> {
                    assertThat(context).hasFailed();
                    assertThat(context.getStartupFailure())
                            .hasStackTraceContaining("CLERK_JWKS_URI");
                });
    }

    @Test
    void cloudProfileLoadsExplicitProductionIssuerAndJwksUri() {
        String issuer = "https://clerk.production.example";
        String jwksUri = "https://clerk.production.example/.well-known/jwks.json";

        cloudContextRunner()
                .withPropertyValues(
                        "CLERK_ISSUER=" + issuer,
                        "CLERK_JWKS_URI=" + jwksUri
                )
                .run(context -> {
                    assertThat(context).hasNotFailed();
                    ClerkSettings settings = context.getBean(ClerkSettings.class);
                    assertThat(settings.issuer()).isEqualTo(issuer);
                    assertThat(settings.jwksUri()).isEqualTo(jwksUri);
                });
    }

    @Test
    void localProfileRetainsDevelopmentIssuerAndJwksDefaults() {
        new ApplicationContextRunner()
                .withInitializer(context -> context.getEnvironment().getPropertySources()
                        .remove(StandardEnvironment.SYSTEM_ENVIRONMENT_PROPERTY_SOURCE_NAME))
                .withUserConfiguration(LocalClerkSettingsProbe.class)
                .run(context -> {
                    assertThat(context).hasNotFailed();
                    ClerkSettings settings = context.getBean(ClerkSettings.class);
                    assertThat(settings.issuer()).isEqualTo(DEVELOPMENT_ISSUER);
                    assertThat(settings.jwksUri()).isEqualTo(DEVELOPMENT_JWKS_URI);
                });
    }

    @Configuration(proxyBeanMethods = false)
    @PropertySource("classpath:application-cloud.properties")
    static class CloudClerkSettingsProbe {

        @Bean
        ClerkSettings clerkSettings(
                @Value("${linkvault.security.clerk.issuer}") String issuer,
                @Value("${linkvault.security.clerk.jwks-uri}") String jwksUri
        ) {
            SecurityConfig securityConfig = new SecurityConfig();
            OAuth2TokenValidator<Jwt> validator = securityConfig.clerkJwtValidator(issuer);
            securityConfig.jwtDecoder(jwksUri, validator);
            return new ClerkSettings(issuer, jwksUri);
        }
    }

    @Configuration(proxyBeanMethods = false)
    @PropertySource("classpath:application-local.properties")
    static class LocalClerkSettingsProbe {

        @Bean
        ClerkSettings clerkSettings(
                @Value("${linkvault.security.clerk.issuer}") String issuer,
                @Value("${linkvault.security.clerk.jwks-uri}") String jwksUri
        ) {
            return new ClerkSettings(issuer, jwksUri);
        }
    }

    private record ClerkSettings(String issuer, String jwksUri) {
    }
}
