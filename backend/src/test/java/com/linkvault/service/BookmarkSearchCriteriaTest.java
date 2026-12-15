package com.linkvault.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.Test;

import com.linkvault.exception.BadRequestException;

class BookmarkSearchCriteriaTest {

    @Test
    void trimsBlankSearchAndParsesInboxAndRepeatedTagValues() {
        UUID firstTag = UUID.randomUUID();
        UUID secondTag = UUID.randomUUID();

        BookmarkSearchCriteria criteria = BookmarkSearchCriteria.from(
                "  ",
                "inbox",
                false,
                List.of(firstTag, secondTag, firstTag)
        );

        assertThat(criteria.query()).isNull();
        assertThat(criteria.inboxOnly()).isTrue();
        assertThat(criteria.favorite()).isFalse();
        assertThat(criteria.tagIds()).containsExactly(firstTag, secondTag);
    }

    @Test
    void rejectsOversizedSearchTagListAndInvalidCollectionValues() {
        assertThatThrownBy(() -> BookmarkSearchCriteria.from("x".repeat(201), null, null, null))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> BookmarkSearchCriteria.from(
                null,
                null,
                null,
                java.util.Collections.nCopies(21, UUID.randomUUID())
        )).isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> BookmarkSearchCriteria.from(null, "not-a-uuid", null, null))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void escapesSqlLikeWildcardsLiterally() {
        assertThat(BookmarkSpecifications.escapeLike("50%_\\"))
                .isEqualTo("50\\%\\_\\\\");
    }
}
