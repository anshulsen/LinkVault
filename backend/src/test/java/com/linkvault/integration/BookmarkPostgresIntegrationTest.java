package com.linkvault.integration;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.List;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;

import org.springframework.dao.DataIntegrityViolationException;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.context.transaction.TestTransaction;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import org.springframework.transaction.support.TransactionTemplate;

import com.linkvault.dto.CreateBookmarkRequest;
import com.linkvault.dto.CreateCollectionRequest;
import com.linkvault.entity.Bookmark;
import com.linkvault.entity.Tag;
import com.linkvault.repository.BookmarkRepository;
import com.linkvault.repository.TagRepository;
import com.linkvault.service.BookmarkSearchCriteria;
import com.linkvault.service.BookmarkService;
import com.linkvault.service.BookmarkPersistenceService;
import com.linkvault.url.BookmarkUrlIdentity;
import com.linkvault.service.CollectionService;

@SpringBootTest
@ActiveProfiles("test")
@Transactional
@EnabledIfEnvironmentVariable(named = "RUN_POSTGRES_INTEGRATION", matches = "true")
class BookmarkPostgresIntegrationTest {

    @DynamicPropertySource
    static void configureTestDataSource(DynamicPropertyRegistry registry) {
        IntegrationTestDataSource dataSource = IntegrationTestDataSource.fromEnvironment();
        registry.add("spring.datasource.url", dataSource::url);
        registry.add("spring.datasource.username", dataSource::username);
        registry.add("spring.datasource.password", dataSource::password);
    }

    @Autowired
    private BookmarkRepository bookmarkRepository;

    @Autowired
    private TagRepository tagRepository;

    @Autowired
    private BookmarkService bookmarkService;

    @Autowired
    private BookmarkPersistenceService bookmarkPersistenceService;

    @Autowired
    private org.springframework.transaction.PlatformTransactionManager transactionManager;

    @Autowired
    private CollectionService collectionService;

    @Autowired
    private EntityManager entityManager;

    @Autowired
    private JdbcTemplate jdbcTemplate;

    @Test
    void flywaySchemaAndDatabaseManagedTimestampsWork() throws InterruptedException {
        Bookmark bookmark = new Bookmark();
        bookmark.setUrl("https://integration.example/bookmark");
        Bookmark saved = bookmarkRepository.saveAndFlush(bookmark);

        Instant createdAt = saved.getCreatedAt();
        Instant originalUpdatedAt = saved.getUpdatedAt();
        assertThat(createdAt).isNotNull();
        assertThat(originalUpdatedAt).isNotNull();

        Thread.sleep(5);
        jdbcTemplate.update(
                "UPDATE bookmarks SET title = ? WHERE id = ?",
                "updated by integration test",
                saved.getId()
        );
        entityManager.refresh(saved);

        assertThat(saved.getUpdatedAt()).isAfter(originalUpdatedAt);
        assertThat(saved.getCreatedAt()).isEqualTo(createdAt);

        TestTransaction.flagForRollback();
    }

    @Test
    void v3ImageUrlColumnPersistsPreviewImage() {
        Bookmark bookmark = new Bookmark();
        bookmark.setUrl("https://integration.example/image-column");
        bookmark.setImageUrl("https://images.example/preview.png");
        Bookmark saved = bookmarkRepository.saveAndFlush(bookmark);
        Long id = jdbcTemplate.queryForObject(
                "SELECT count(*) FROM bookmarks WHERE id = ? AND image_url = ?",
                Long.class,
                saved.getId(),
                "https://images.example/preview.png"
        );

        assertThat(id).isEqualTo(1L);
    }

    @Test
    void searchesAllTextFieldsCaseInsensitivelyAndEscapesLikeWildcards() {
        Bookmark byTitle = bookmark("https://title.example/", "Spring Notes", null);
        Bookmark byUrl = bookmark("https://example.com/SPrInG-guide", "A link", null);
        Bookmark byDescription = bookmark("https://description.example/", "Other", "The SPRING guide");
        Bookmark wildcard = bookmark("https://wildcard.example/", "Price 50%_off", null);
        bookmarkRepository.saveAllAndFlush(java.util.List.of(byTitle, byUrl, byDescription, wildcard));

        var matching = bookmarkService.list(0, 100, BookmarkSearchCriteria.from(" spring ", null, null, null));
        var wildcardMatching = bookmarkService.list(0, 100, BookmarkSearchCriteria.from("50%_", null, null, null));

        assertThat(matching.items()).extracting(item -> item.id())
                .containsExactlyInAnyOrder(byTitle.getId(), byUrl.getId(), byDescription.getId());
        assertThat(wildcardMatching.items()).extracting(item -> item.id()).containsExactly(wildcard.getId());
    }

    @Test
    void combinesCollectionFavoriteAndAnyTagFiltersWithoutDuplicateRows() {
        CreateCollectionRequest collectionRequest = new CreateCollectionRequest();
        collectionRequest.setName("Search integration collection");
        var collection = collectionService.create(collectionRequest);

        Tag firstTag = new Tag();
        firstTag.setName("SearchOne");
        Tag secondTag = new Tag();
        secondTag.setName("SearchTwo");
        tagRepository.saveAllAndFlush(java.util.List.of(firstTag, secondTag));

        Bookmark bothTags = bookmark("https://filters.example/both", "Both tags", null);
        bothTags.setCollection(collectionEntity(collection.id()));
        bothTags.setFavorite(true);
        bothTags.getTags().addAll(java.util.List.of(firstTag, secondTag));

        Bookmark secondTagOnly = bookmark("https://filters.example/second", "Second tag", null);
        secondTagOnly.setCollection(collectionEntity(collection.id()));
        secondTagOnly.setFavorite(true);
        secondTagOnly.getTags().add(secondTag);

        Bookmark notFavorite = bookmark("https://filters.example/not-favorite", "Not favorite", null);
        notFavorite.setCollection(collectionEntity(collection.id()));
        notFavorite.getTags().add(firstTag);

        Bookmark inInbox = bookmark("https://filters.example/inbox", "Inbox", null);
        inInbox.setFavorite(true);
        inInbox.getTags().add(firstTag);
        bookmarkRepository.saveAllAndFlush(java.util.List.of(bothTags, secondTagOnly, notFavorite, inInbox));

        var page = bookmarkService.list(0, 20, BookmarkSearchCriteria.from(
                null,
                collection.id().toString(),
                true,
                java.util.List.of(firstTag.getId(), secondTag.getId())
        ));
        var inboxPage = bookmarkService.list(0, 20, BookmarkSearchCriteria.from(null, "inbox", true, null));

        assertThat(page.items()).extracting(item -> item.id())
                .containsExactlyInAnyOrder(bothTags.getId(), secondTagOnly.getId());
        assertThat(page.totalElements()).isEqualTo(2);
        assertThat(inboxPage.items()).extracting(item -> item.id()).containsExactly(inInbox.getId());
    }

    @Test
    void stableSortAndPaginationApplyAfterFilters() {
        Bookmark olderId = bookmark("https://sort.example/a", "Sorted", null);
        Bookmark middleId = bookmark("https://sort.example/b", "Sorted", null);
        Bookmark newestId = bookmark("https://sort.example/c", "Sorted", null);
        olderId.setFavorite(true);
        middleId.setFavorite(true);
        newestId.setFavorite(true);
        bookmarkRepository.saveAllAndFlush(java.util.List.of(olderId, middleId, newestId));
        java.util.List<Bookmark> saved = java.util.List.of(olderId, middleId, newestId);
        for (Bookmark item : saved) {
            jdbcTemplate.update(
                    "UPDATE bookmarks SET created_at = TIMESTAMPTZ '2025-01-01T00:00:00Z' WHERE id = ?",
                    item.getId()
            );
        }
        entityManager.flush();
        entityManager.clear();

        java.util.List<UUID> expectedIds = jdbcTemplate.queryForList(
                "SELECT id FROM bookmarks WHERE url LIKE 'https://sort.example/%' ORDER BY id DESC",
                UUID.class
        );
        var firstPage = bookmarkService.list(0, 1, BookmarkSearchCriteria.from("Sorted", null, true, null));
        var secondPage = bookmarkService.list(1, 1, BookmarkSearchCriteria.from("Sorted", null, true, null));

        assertThat(firstPage.items()).hasSize(1);
        assertThat(firstPage.items().getFirst().id()).isEqualTo(expectedIds.getFirst());
        assertThat(secondPage.items().getFirst().id()).isEqualTo(expectedIds.get(1));
        assertThat(firstPage.totalElements()).isEqualTo(3);
        assertThat(firstPage.totalPages()).isEqualTo(3);
    }

    @Test
    void flywayCreatesTrigramSearchIndexes() {
        assertThat(jdbcTemplate.queryForObject(
                "SELECT count(*) FROM pg_extension WHERE extname = 'pg_trgm'",
                Long.class
        )).isEqualTo(1L);
        assertThat(jdbcTemplate.queryForObject(
                "SELECT count(*) FROM pg_indexes WHERE schemaname = current_schema() AND indexname IN "
                        + "('idx_bookmarks_title_trgm', 'idx_bookmarks_url_trgm', 'idx_bookmarks_description_trgm', "
                        + "'idx_bookmarks_created_at_id_desc')",
                Long.class
        )).isEqualTo(4L);
    }

    @Test
    void v5AddsBackfilledIdentityColumnsAndUniqueFingerprintIndex() {
        assertThat(jdbcTemplate.queryForObject(
                "SELECT count(*) FROM information_schema.columns WHERE table_schema = current_schema() "
                        + "AND table_name = 'bookmarks' AND column_name IN ('url_identity', 'url_fingerprint')",
                Long.class
        )).isEqualTo(2L);
        assertThat(jdbcTemplate.queryForObject(
                "SELECT count(*) FROM pg_indexes WHERE schemaname = current_schema() "
                        + "AND indexname = 'uq_bookmarks_url_fingerprint' AND indexdef ILIKE 'CREATE UNIQUE INDEX%'",
                Long.class
        )).isEqualTo(1L);
    }

    @Test
    void duplicateIdentityIsRejectedAcrossCollectionsWithExistingBookmarkDetails() {
        String url = "https://example.com/m10-" + UUID.randomUUID();
        CreateCollectionRequest collectionRequest = new CreateCollectionRequest();
        collectionRequest.setName("Duplicate test " + UUID.randomUUID());
        var collection = collectionService.create(collectionRequest);
        CreateBookmarkRequest firstRequest = new CreateBookmarkRequest();
        firstRequest.setUrl(url);
        firstRequest.setCollectionId(collection.id());
        var identity = BookmarkUrlIdentity.from(url);
        var existing = bookmarkPersistenceService.create(firstRequest, identity, "Existing", null,
                "example.com", null);

        CreateBookmarkRequest duplicateRequest = new CreateBookmarkRequest();
        duplicateRequest.setUrl(url.replace("https://example.com/", "HTTPS://EXAMPLE.COM:443/"));

        org.assertj.core.api.Assertions.assertThatThrownBy(() -> bookmarkPersistenceService.create(
                duplicateRequest,
                BookmarkUrlIdentity.from(duplicateRequest.getUrl()),
                null,
                null,
                "example.com",
                null
        )).isInstanceOfSatisfying(com.linkvault.exception.DuplicateBookmarkException.class, exception -> {
            assertThat(exception.getExistingBookmark().id()).isEqualTo(existing.id());
            assertThat(exception.getExistingBookmark().collectionId()).isEqualTo(collection.id());
        });
    }

    @Test
    @Transactional(propagation = org.springframework.transaction.annotation.Propagation.NOT_SUPPORTED)
    void uniqueFingerprintIndexRejectsConcurrentDuplicateInserts() throws Exception {
        String url = "https://concurrent.example/" + UUID.randomUUID();
        BookmarkUrlIdentity identity = BookmarkUrlIdentity.from(url);
        UUID firstId = UUID.randomUUID();
        UUID secondId = UUID.randomUUID();
        CountDownLatch ready = new CountDownLatch(2);
        CountDownLatch start = new CountDownLatch(1);
        ExecutorService executor = Executors.newFixedThreadPool(2);
        TransactionTemplate transaction = new TransactionTemplate(transactionManager);

        try {
            java.util.concurrent.Callable<Boolean> insertFirst = concurrentInsert(
                    firstId, url, identity, ready, start, transaction);
            java.util.concurrent.Callable<Boolean> insertSecond = concurrentInsert(
                    secondId, url, identity, ready, start, transaction);
            Future<Boolean> first = executor.submit(insertFirst);
            Future<Boolean> second = executor.submit(insertSecond);
            ready.await();
            start.countDown();

            assertThat(List.of(first.get(), second.get())).containsExactlyInAnyOrder(true, false);
        } finally {
            start.countDown();
            executor.shutdownNow();
            jdbcTemplate.update("DELETE FROM bookmarks WHERE id IN (?, ?)", firstId, secondId);
        }
    }

    private java.util.concurrent.Callable<Boolean> concurrentInsert(
            UUID id,
            String url,
            BookmarkUrlIdentity identity,
            CountDownLatch ready,
            CountDownLatch start,
            TransactionTemplate transaction
    ) {
        return () -> {
            ready.countDown();
            start.await();
            try {
                transaction.execute(status -> {
                    jdbcTemplate.update(
                            "INSERT INTO bookmarks (id, url, url_identity, url_fingerprint) VALUES (?, ?, ?, ?)",
                            id,
                            url,
                            identity.canonicalUrl(),
                            identity.fingerprint()
                    );
                    return null;
                });
                return true;
            } catch (DataIntegrityViolationException exception) {
                return false;
            }
        };
    }

    @Test
    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    void deletingCollectionPreservesBookmarkAndMovesItToInbox() {
        String bookmarkUrl = "https://integration.example/collection-bookmark-" + UUID.randomUUID();
        UUID collectionId = null;
        UUID bookmarkId = null;
        Throwable testFailure = null;

        try {
            CreateCollectionRequest collectionRequest = new CreateCollectionRequest();
            collectionRequest.setName("Integration collection");
            var collection = collectionService.create(collectionRequest);
            collectionId = collection.id();

            CreateBookmarkRequest bookmarkRequest = new CreateBookmarkRequest();
            bookmarkRequest.setUrl(bookmarkUrl);
            bookmarkRequest.setCollectionId(collection.id());
            var createdBookmark = bookmarkService.create(bookmarkRequest);
            bookmarkId = createdBookmark.id();

            assertThat(bookmarkService.getById(createdBookmark.id()).collectionId())
                    .isEqualTo(collection.id());

            collectionService.delete(collection.id());

            assertThat(bookmarkRepository.findById(createdBookmark.id())).isPresent();
            assertThat(bookmarkService.getById(createdBookmark.id()).collectionId()).isNull();
        } catch (RuntimeException | Error failure) {
            testFailure = failure;
            throw failure;
        } finally {
            cleanupCollectionDeletionTest(bookmarkId, bookmarkUrl, collectionId, testFailure);
        }
    }

    private void cleanupCollectionDeletionTest(
            UUID bookmarkId,
            String bookmarkUrl,
            UUID collectionId,
            Throwable testFailure
    ) {
        Throwable cleanupFailure = null;
        try {
            if (bookmarkId == null) {
                jdbcTemplate.update("DELETE FROM bookmarks WHERE url = ?", bookmarkUrl);
            } else {
                jdbcTemplate.update("DELETE FROM bookmarks WHERE id = ?", bookmarkId);
            }
        } catch (Throwable failure) {
            cleanupFailure = failure;
        }

        if (collectionId != null) {
            try {
                jdbcTemplate.update("DELETE FROM collections WHERE id = ?", collectionId);
            } catch (Throwable failure) {
                if (cleanupFailure == null) {
                    cleanupFailure = failure;
                } else {
                    cleanupFailure.addSuppressed(failure);
                }
            }
        }

        if (cleanupFailure == null) {
            return;
        }
        if (testFailure != null) {
            testFailure.addSuppressed(cleanupFailure);
        } else if (cleanupFailure instanceof RuntimeException runtimeException) {
            throw runtimeException;
        } else if (cleanupFailure instanceof Error error) {
            throw error;
        } else {
            throw new IllegalStateException("Integration test cleanup failed.", cleanupFailure);
        }
    }

    private Bookmark bookmark(String url, String title, String description) {
        Bookmark bookmark = new Bookmark();
        bookmark.setUrl(url);
        bookmark.setTitle(title);
        bookmark.setDescription(description);
        return bookmark;
    }

    private com.linkvault.entity.BookmarkCollection collectionEntity(java.util.UUID collectionId) {
        return entityManager.getReference(com.linkvault.entity.BookmarkCollection.class, collectionId);
    }
}
