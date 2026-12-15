package com.linkvault.service;

import static org.assertj.core.api.Assertions.assertThatCode;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;
import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import com.linkvault.exception.BadRequestException;

class BookmarkUrlValidatorTest {

    private final BookmarkUrlValidator validator = new BookmarkUrlValidator();

    @ParameterizedTest
    @ValueSource(strings = {
            "http://example.com",
            "https://example.com/path?q=one#section",
            "HTTPS://example.com:8443/path",
            "http://127.0.0.1:8080/"
    })
    void acceptsAbsoluteHttpUrlsWithHosts(String value) {
        assertThatCode(() -> validator.validate(value)).doesNotThrowAnyException();
    }

    @ParameterizedTest
    @ValueSource(strings = {
            " ",
            "not a URL",
            "ftp://example.com/file",
            "http:///missing-host",
            "/relative/path",
            "http://-bad.example/path",
            "http://example.com:/path",
            "https://user:password@example.com/path",
            "https://example.com:bad-port/path",
            "http://example.com:99999/"
    })
    void rejectsBlankMalformedUnsupportedOrHostlessUrls(String value) {
        assertThatThrownBy(() -> validator.validate(value))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void rejectsNull() {
        assertThatThrownBy(() -> validator.validate(null))
                .isInstanceOf(BadRequestException.class);
    }
}
