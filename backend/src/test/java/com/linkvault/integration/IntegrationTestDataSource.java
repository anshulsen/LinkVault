package com.linkvault.integration;

import java.net.URI;
import java.util.Locale;
import java.util.Set;

final class IntegrationTestDataSource {

    private static final String TEST_DATABASE = "linkvault_integration";
    private static final Set<String> LOOPBACK_HOSTS = Set.of("localhost", "127.0.0.1", "::1");

    private final String url;
    private final String username;
    private final String password;

    private IntegrationTestDataSource(String url, String username, String password) {
        this.url = url;
        this.username = username;
        this.password = password;
    }

    static IntegrationTestDataSource fromEnvironment() {
        String url = required("LINKVAULT_TEST_DATASOURCE_URL");
        validateUrl(url);
        return new IntegrationTestDataSource(
                url,
                required("LINKVAULT_TEST_DATASOURCE_USERNAME"),
                required("LINKVAULT_TEST_DATASOURCE_PASSWORD")
        );
    }

    static void validateUrl(String jdbcUrl) {
        if (jdbcUrl == null || !jdbcUrl.startsWith("jdbc:postgresql://")) {
            throw unsafeDataSource();
        }

        try {
            URI uri = URI.create(jdbcUrl.substring("jdbc:".length()));
            String host = uri.getHost();
            if (host == null) {
                throw unsafeDataSource();
            }
            host = host.toLowerCase(Locale.ROOT);
            if (host.startsWith("[") && host.endsWith("]")) {
                host = host.substring(1, host.length() - 1);
            }

            String databasePath = uri.getPath();
            if (!LOOPBACK_HOSTS.contains(host)
                    || !("/" + TEST_DATABASE).equals(databasePath)
                    || uri.getUserInfo() != null
                    || queryContainsCredentials(uri.getRawQuery())) {
                throw unsafeDataSource();
            }
        } catch (IllegalArgumentException exception) {
            throw unsafeDataSource();
        }
    }

    String url() {
        return url;
    }

    String username() {
        return username;
    }

    String password() {
        return password;
    }

    private static String required(String name) {
        String value = System.getenv(name);
        if (value == null || value.isBlank()) {
            throw new IllegalStateException(
                    "PostgreSQL integration tests require dedicated test datasource environment variables."
            );
        }
        return value;
    }

    private static boolean queryContainsCredentials(String query) {
        if (query == null) {
            return false;
        }
        for (String parameter : query.split("&")) {
            String name = parameter.split("=", 2)[0];
            if (name.equalsIgnoreCase("user") || name.equalsIgnoreCase("password")) {
                return true;
            }
        }
        return false;
    }

    private static IllegalStateException unsafeDataSource() {
        return new IllegalStateException(
                "PostgreSQL integration tests are restricted to loopback and the linkvault_integration database."
        );
    }
}
