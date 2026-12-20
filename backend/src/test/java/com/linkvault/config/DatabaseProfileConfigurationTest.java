package com.linkvault.config;

import static org.assertj.core.api.Assertions.assertThat;

import java.io.IOException;
import java.io.InputStream;
import java.io.UncheckedIOException;
import java.util.Properties;

import org.junit.jupiter.api.Test;

class DatabaseProfileConfigurationTest {

    @Test
    void baseConfigurationIsFailClosedWithoutASelectedProfile() throws IOException {
        Properties base = load("application.properties");

        assertThat(base.getProperty("spring.profiles.default")).isNull();
        assertThat(base.getProperty("spring.jpa.hibernate.ddl-auto")).isEqualTo("validate");
        assertThat(base.getProperty("spring.flyway.enabled")).isEqualTo("false");
        assertThat(base.getProperty("spring.flyway.locations")).isEqualTo("classpath:db/migration");
    }

    @Test
    void localProfilePreservesDevelopmentDatasourceAndEnablesFlyway() throws IOException {
        Properties local = load("application-local.properties");

        assertThat(local.getProperty("spring.datasource.url"))
                .isEqualTo("${SPRING_DATASOURCE_URL:jdbc:postgresql://localhost:5432/linkvault}");
        assertThat(local.getProperty("spring.datasource.username"))
                .isEqualTo("${SPRING_DATASOURCE_USERNAME:linkvault}");
        assertThat(local.getProperty("spring.jpa.hibernate.ddl-auto")).isEqualTo("update");
        assertThat(local.getProperty("spring.flyway.enabled")).isEqualTo("true");
    }

    @Test
    void cloudProfileRequiresDatasourceAndValidatesSchemaWithFlywayEnabled() throws IOException {
        Properties cloud = load("application-cloud.properties");

        assertThat(cloud.getProperty("spring.datasource.url")).isEqualTo("${SPRING_DATASOURCE_URL}");
        assertThat(cloud.getProperty("spring.datasource.username")).isEqualTo("${SPRING_DATASOURCE_USERNAME}");
        assertThat(cloud.getProperty("spring.datasource.password")).isEqualTo("${SPRING_DATASOURCE_PASSWORD}");
        assertThat(cloud.getProperty("spring.jpa.hibernate.ddl-auto")).isEqualTo("validate");
        assertThat(cloud.getProperty("spring.flyway.enabled")).isEqualTo("true");
        assertThat(load("application.properties").getProperty("spring.flyway.locations"))
                .isEqualTo("classpath:db/migration");
    }

    @Test
    void testProfileValidatesSchemaAndEnablesFlyway() throws IOException {
        Properties test = load("application-test.properties");

        assertThat(test.getProperty("spring.jpa.hibernate.ddl-auto")).isEqualTo("validate");
        assertThat(test.getProperty("spring.flyway.enabled")).isEqualTo("true");
        assertThat(test.getProperty("spring.flyway.locations")).isEqualTo("classpath:db/migration");
    }

    private Properties load(String resourceName) {
        try (InputStream input = getClass().getResourceAsStream("/" + resourceName)) {
            assertThat(input).as("classpath resource %s", resourceName).isNotNull();
            Properties properties = new Properties();
            properties.load(input);
            return properties;
        } catch (IOException exception) {
            throw new UncheckedIOException(exception);
        }
    }
}
