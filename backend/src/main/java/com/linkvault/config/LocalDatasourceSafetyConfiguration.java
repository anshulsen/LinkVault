package com.linkvault.config;

import java.net.URI;
import java.util.Locale;
import java.util.Set;

import org.springframework.beans.factory.config.BeanFactoryPostProcessor;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Configuration;
import org.springframework.core.env.Environment;
import org.springframework.core.env.Profiles;

@Configuration(proxyBeanMethods = false)
public class LocalDatasourceSafetyConfiguration {

    private static final String JDBC_PREFIX = "jdbc:postgresql://";
    private static final Set<String> LOOPBACK_HOSTS = Set.of("localhost", "127.0.0.1", "::1");

    @Bean
    static BeanFactoryPostProcessor localDatasourceHostGuard(Environment environment) {
        return beanFactory -> validateLocalDatasource(environment);
    }

    static void validateLocalDatasource(Environment environment) {
        if (!environment.acceptsProfiles(Profiles.of("local"))) {
            return;
        }

        String jdbcUrl = environment.getProperty("spring.datasource.url");
        if (jdbcUrl == null || !jdbcUrl.startsWith(JDBC_PREFIX)) {
            throw unsafeDatasource();
        }

        try {
            URI uri = URI.create(jdbcUrl.substring("jdbc:".length()));
            String host = uri.getHost();
            if (host == null) {
                throw unsafeDatasource();
            }
            host = host.toLowerCase(Locale.ROOT);
            if (host.startsWith("[") && host.endsWith("]")) {
                host = host.substring(1, host.length() - 1);
            }
            if (!LOOPBACK_HOSTS.contains(host)) {
                throw unsafeDatasource();
            }
        } catch (IllegalArgumentException exception) {
            throw unsafeDatasource();
        }
    }

    private static IllegalStateException unsafeDatasource() {
        return new IllegalStateException(
                "The local Spring profile may connect only to a loopback PostgreSQL host."
        );
    }
}
