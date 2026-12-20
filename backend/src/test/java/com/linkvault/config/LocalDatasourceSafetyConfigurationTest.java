package com.linkvault.config;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;
import org.springframework.boot.test.context.runner.ApplicationContextRunner;
import org.springframework.mock.env.MockEnvironment;

class LocalDatasourceSafetyConfigurationTest {

    @ParameterizedTest
    @ValueSource(strings = {
            "jdbc:postgresql://localhost:5432/linkvault",
            "jdbc:postgresql://127.0.0.1:5432/linkvault",
            "jdbc:postgresql://[::1]:5432/linkvault"
    })
    void localProfileAcceptsLoopbackPostgresqlHosts(String jdbcUrl) {
        MockEnvironment environment = localEnvironment(jdbcUrl);

        LocalDatasourceSafetyConfiguration.validateLocalDatasource(environment);
    }

    @ParameterizedTest
    @ValueSource(strings = {
            "jdbc:postgresql://db.example.supabase.co:5432/postgres",
            "jdbc:postgresql://192.168.1.20:5432/linkvault",
            "jdbc:mysql://localhost:3306/linkvault",
            "not-a-jdbc-url"
    })
    void localProfileRejectsNonLoopbackOrInvalidDatasourceUrls(String jdbcUrl) {
        MockEnvironment environment = localEnvironment(jdbcUrl);

        assertThatThrownBy(() -> LocalDatasourceSafetyConfiguration.validateLocalDatasource(environment))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("loopback PostgreSQL host");
    }

    @ParameterizedTest
    @ValueSource(strings = {"cloud", "test"})
    void localDatasourceGuardDoesNotRejectSupportedNonLocalProfiles(String profile) {
        MockEnvironment environment = new MockEnvironment();
        environment.setActiveProfiles(profile);
        environment.setProperty("spring.datasource.url", "jdbc:postgresql://db.example:5432/linkvault");

        LocalDatasourceSafetyConfiguration.validateLocalDatasource(environment);
    }

    @ParameterizedTest
    @ValueSource(strings = {"cloud", "none"})
    void springContextCanStartWithRemoteDatasourceWhenLocalProfileIsNotSelected(String profile) {
        new ApplicationContextRunner()
                .withInitializer(context -> context.getEnvironment().setActiveProfiles(profile))
                .withUserConfiguration(LocalDatasourceSafetyConfiguration.class)
                .withPropertyValues("spring.datasource.url=jdbc:postgresql://db.example:5432/linkvault")
                .run(context -> assertThat(context).hasNotFailed());
    }

    private MockEnvironment localEnvironment(String jdbcUrl) {
        MockEnvironment environment = new MockEnvironment();
        environment.setActiveProfiles("local");
        environment.setProperty("spring.datasource.url", jdbcUrl);
        return environment;
    }

    @Test
    void localProfileFailsDuringContextRefreshForRemoteDatasource() {
        new ApplicationContextRunner()
                .withInitializer(context -> context.getEnvironment().setActiveProfiles("local"))
                .withUserConfiguration(LocalDatasourceSafetyConfiguration.class)
                .withPropertyValues("spring.datasource.url=jdbc:postgresql://db.example:5432/linkvault")
                .run(context -> {
                    assertThat(context).hasFailed();
                    assertThat(context.getStartupFailure())
                            .hasStackTraceContaining("local Spring profile may connect only to a loopback PostgreSQL host");
                });
    }
}
