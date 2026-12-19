package com.linkvault.integration;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

class IntegrationTestDataSourceTest {

    @Test
    void acceptsOnlyTheDedicatedLoopbackIntegrationDatabase() {
        assertThatCode(() -> IntegrationTestDataSource.validateUrl(
                "jdbc:postgresql://localhost:5432/linkvault_integration"
        )).doesNotThrowAnyException();
        assertThatCode(() -> IntegrationTestDataSource.validateUrl(
                "jdbc:postgresql://127.0.0.1:5433/linkvault_integration?sslmode=disable"
        )).doesNotThrowAnyException();
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "jdbc:postgresql://db.example.supabase.co:5432/linkvault_integration",
            "jdbc:postgresql://aws-0-region.pooler.supabase.com:5432/linkvault_integration",
            "jdbc:postgresql://remote.example:5432/linkvault_integration",
            "jdbc:postgresql://localhost:5432/linkvault",
            "jdbc:postgresql://user:secret@localhost:5432/linkvault_integration",
            "jdbc:postgresql://localhost:5432/linkvault_integration?password=secret"
    })
    void rejectsCloudRemoteOrCredentialBearingDatasourceUrls(String url) {
        assertThatThrownBy(() -> IntegrationTestDataSource.validateUrl(url))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("restricted to loopback");
    }
}
