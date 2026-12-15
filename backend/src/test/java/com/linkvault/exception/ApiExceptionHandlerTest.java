package com.linkvault.exception;

import static org.assertj.core.api.Assertions.assertThat;

import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;

class ApiExceptionHandlerTest {

    @Test
    void reportsConcurrentBookmarkUpdatesAsGenericConflict() {
        var response = new ApiExceptionHandler().handleConcurrentBookmarkUpdate(
                new ConcurrentBookmarkUpdateException()
        );

        assertThat(response.getStatusCode()).isEqualTo(HttpStatus.CONFLICT);
        assertThat(response.getBody().getDetail())
                .isEqualTo("The bookmark changed during this update. Please retry.")
                .doesNotContain("https://", "SQL", "database");
    }
}
