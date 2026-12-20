package com.linkvault.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;

import com.linkvault.dto.BookmarkResponse;
import com.linkvault.dto.CreateBookmarkRequest;
import com.linkvault.dto.UpdateBookmarkRequest;
import com.linkvault.exception.DuplicateBookmarkException;
import com.linkvault.url.BookmarkUrlIdentity;

class BookmarkMetadataOrchestrationTest {

    private static final String OWNER_ID = "test-owner";

    private BookmarkPersistenceService persistenceService;
    private BookmarkMetadataExtractor metadataExtractor;
    private BookmarkService bookmarkService;

    @BeforeEach
    void setUp() {
        persistenceService = mock(BookmarkPersistenceService.class);
        metadataExtractor = mock(BookmarkMetadataExtractor.class);
        bookmarkService = new BookmarkService(
                persistenceService,
                new BookmarkUrlValidator(),
                metadataExtractor
        );
    }

    @Test
    void createPreservesExplicitTextAndUsesExtractedFallbacks() {
        UUID id = UUID.randomUUID();
        CreateBookmarkRequest request = new CreateBookmarkRequest();
        request.setUrl("https://example.com/article");
        request.setTitle("User title");
        when(metadataExtractor.extract(request.getUrl()))
                .thenReturn(new BookmarkMetadata("Page title", "Page description", "example.com", "https://example.com/og.png"));
        when(persistenceService.create(request, BookmarkUrlIdentity.from(request.getUrl()), "User title", "Page description", "example.com", "https://example.com/og.png", OWNER_ID))
                .thenReturn(response(id));

        bookmarkService.create(request, OWNER_ID);

        verify(persistenceService).create(
                request,
                BookmarkUrlIdentity.from(request.getUrl()),
                "User title",
                "Page description",
                "example.com",
                "https://example.com/og.png",
                OWNER_ID);
    }

    @Test
    void extractionFailureDoesNotPreventCreateOrLoseExplicitText() {
        CreateBookmarkRequest request = new CreateBookmarkRequest();
        request.setUrl("https://example.com/article");
        request.setTitle("Manual title");
        request.setDescription("Manual description");
        when(metadataExtractor.extract(request.getUrl())).thenThrow(new IllegalStateException("fetch failed"));
        when(persistenceService.create(request, BookmarkUrlIdentity.from(request.getUrl()), "Manual title", "Manual description", "example.com", null, OWNER_ID))
                .thenReturn(response(UUID.randomUUID()));

        bookmarkService.create(request, OWNER_ID);

        verify(persistenceService).create(
                request,
                BookmarkUrlIdentity.from(request.getUrl()),
                "Manual title",
                "Manual description",
                "example.com",
                null,
                OWNER_ID);
    }

    @Test
    void unchangedUrlDoesNotFetchAgainAndKeepsPutReplacementSemantics() {
        UUID id = UUID.randomUUID();
        UpdateBookmarkRequest request = updateRequest("https://example.com/article");
        when(persistenceService.getUrl(id, OWNER_ID)).thenReturn(request.getUrl());
        when(persistenceService.update(id, request.getUrl(), BookmarkUrlIdentity.from(request.getUrl()), request, null, null, "example.com", null, false, OWNER_ID))
                .thenReturn(response(id));

        bookmarkService.update(id, request, OWNER_ID);

        verifyNoInteractions(metadataExtractor);
        verify(persistenceService).update(
                id,
                request.getUrl(),
                BookmarkUrlIdentity.from(request.getUrl()),
                request,
                null,
                null,
                "example.com",
                null,
                false,
                OWNER_ID);
    }

    @Test
    void changedUrlUsesFreshMetadataWithoutCarryingOldValuesWhenFetchFails() {
        UUID id = UUID.randomUUID();
        UpdateBookmarkRequest request = updateRequest("https://new.example/article");
        request.setTitle("Explicit title");
        when(persistenceService.getUrl(id, OWNER_ID)).thenReturn("https://old.example/article");
        when(metadataExtractor.extract(request.getUrl())).thenReturn(
                BookmarkMetadata.unavailable("new.example"));
        when(persistenceService.update(
                        id,
                        "https://old.example/article",
                        BookmarkUrlIdentity.from(request.getUrl()),
                        request,
                        "Explicit title",
                        null,
                        "new.example",
                        null,
                        true
                , OWNER_ID))
                .thenReturn(response(id));

        bookmarkService.update(id, request, OWNER_ID);

        verify(metadataExtractor).extract(request.getUrl());
        verify(persistenceService).update(
                        id,
                        "https://old.example/article",
                        BookmarkUrlIdentity.from(request.getUrl()),
                        request,
                        "Explicit title",
                        null,
                        "new.example",
                        null,
                        true,
                        OWNER_ID);
    }

    @Test
    void oversizedExtractedDomainIsDiscardedBeforePersistence() {
        CreateBookmarkRequest request = new CreateBookmarkRequest();
        request.setUrl("https://example.com/article");
        String oversizedDomain = "a".repeat(254);
        when(metadataExtractor.extract(request.getUrl())).thenReturn(
                new BookmarkMetadata("Page title", "Description", oversizedDomain, null)
        );
        when(persistenceService.create(
                request,
                BookmarkUrlIdentity.from(request.getUrl()),
                "Page title",
                "Description",
                null,
                null,
                OWNER_ID))
                .thenReturn(response(UUID.randomUUID()));

        bookmarkService.create(request, OWNER_ID);

        verify(persistenceService).create(
                request,
                BookmarkUrlIdentity.from(request.getUrl()),
                "Page title",
                "Description",
                null,
                null,
                OWNER_ID);
    }

    @Test
    void databaseFingerprintRaceBecomesStructuredDuplicateConflict() {
        CreateBookmarkRequest request = new CreateBookmarkRequest();
        request.setUrl("https://example.com/raced");
        BookmarkUrlIdentity identity = BookmarkUrlIdentity.from(request.getUrl());
        BookmarkResponse existing = response(UUID.randomUUID());
        ConstraintViolationException violation = mock(ConstraintViolationException.class);
        when(violation.getConstraintName()).thenReturn("uq_bookmarks_owner_url_fingerprint");
        DataIntegrityViolationException databaseConflict = new DataIntegrityViolationException(
                "constraint conflict",
                violation
        );
        when(metadataExtractor.extract(request.getUrl())).thenReturn(BookmarkMetadata.unavailable("example.com"));
        when(persistenceService.create(request, identity, null, null, "example.com", null, OWNER_ID))
                .thenThrow(databaseConflict);
        when(persistenceService.findByFingerprint(OWNER_ID, identity.fingerprint())).thenReturn(existing);

        org.assertj.core.api.Assertions.assertThatThrownBy(() -> bookmarkService.create(request, OWNER_ID))
                .isInstanceOfSatisfying(DuplicateBookmarkException.class, exception ->
                        assertThat(exception.getExistingBookmark()).isEqualTo(existing));
    }

    @Test
    void databaseConflictStillReturns409WhenWinningRowDisappearsBeforeLookup() {
        CreateBookmarkRequest request = new CreateBookmarkRequest();
        request.setUrl("https://example.com/deleted-during-race");
        BookmarkUrlIdentity identity = BookmarkUrlIdentity.from(request.getUrl());
        ConstraintViolationException violation = mock(ConstraintViolationException.class);
        when(violation.getConstraintName()).thenReturn("uq_bookmarks_owner_url_fingerprint");
        when(metadataExtractor.extract(request.getUrl())).thenReturn(BookmarkMetadata.unavailable("example.com"));
        when(persistenceService.create(request, identity, null, null, "example.com", null, OWNER_ID))
                .thenThrow(new DataIntegrityViolationException("constraint conflict", violation));
        when(persistenceService.findByFingerprint(OWNER_ID, identity.fingerprint()))
                .thenThrow(new IllegalStateException("row was removed concurrently"));

        org.assertj.core.api.Assertions.assertThatThrownBy(() -> bookmarkService.create(request, OWNER_ID))
                .isInstanceOfSatisfying(DuplicateBookmarkException.class, exception ->
                        assertThat(exception.getExistingBookmark()).isNull());
    }

    @Test
    void urlChangingPutDatabaseRaceBecomesDuplicateConflict() {
        UUID id = UUID.randomUUID();
        String oldUrl = "https://old.example/article";
        UpdateBookmarkRequest request = updateRequest("https://new.example/article");
        BookmarkUrlIdentity identity = BookmarkUrlIdentity.from(request.getUrl());
        BookmarkResponse existing = response(UUID.randomUUID());
        ConstraintViolationException violation = mock(ConstraintViolationException.class);
        when(violation.getConstraintName()).thenReturn("uq_bookmarks_owner_url_fingerprint");
        when(persistenceService.getUrl(id, OWNER_ID)).thenReturn(oldUrl);
        when(metadataExtractor.extract(request.getUrl())).thenReturn(BookmarkMetadata.unavailable("new.example"));
        when(persistenceService.update(
                id,
                oldUrl,
                identity,
                request,
                null,
                null,
                "new.example",
                null,
                true,
                OWNER_ID)).thenThrow(new DataIntegrityViolationException("constraint conflict", violation));
        when(persistenceService.findByFingerprint(OWNER_ID, identity.fingerprint())).thenReturn(existing);

        org.assertj.core.api.Assertions.assertThatThrownBy(() -> bookmarkService.update(id, request, OWNER_ID))
                .isInstanceOfSatisfying(DuplicateBookmarkException.class, exception ->
                        assertThat(exception.getExistingBookmark()).isEqualTo(existing));
    }

    @Test
    void invalidUrlIsRejectedBeforeExternalFetch() {
        CreateBookmarkRequest request = new CreateBookmarkRequest();
        request.setUrl("ftp://example.com/file");

        org.assertj.core.api.Assertions.assertThatThrownBy(() -> bookmarkService.create(request, OWNER_ID))
                .isInstanceOf(com.linkvault.exception.BadRequestException.class);

        verify(metadataExtractor, never()).extract(any());
    }

    private UpdateBookmarkRequest updateRequest(String url) {
        UpdateBookmarkRequest request = new UpdateBookmarkRequest();
        request.setUrl(url);
        request.setIsFavorite(false);
        request.setTagIds(List.of());
        return request;
    }

    private BookmarkResponse response(UUID id) {
        return new BookmarkResponse(
                id,
                "https://example.com/article",
                null,
                null,
                "example.com",
                null,
                false,
                null,
                List.of(),
                Instant.parse("2026-01-01T00:00:00Z"),
                Instant.parse("2026-01-01T00:00:00Z")
        );
    }
}
