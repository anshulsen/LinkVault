package com.linkvault.integration;

import static org.assertj.core.api.Assertions.assertThat;

import java.time.Instant;
import java.util.UUID;

import jakarta.persistence.EntityManager;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.condition.EnabledIfEnvironmentVariable;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.transaction.TestTransaction;
import org.springframework.transaction.annotation.Transactional;

import com.linkvault.dto.CreateBookmarkRequest;
import com.linkvault.dto.CreateCollectionRequest;
import com.linkvault.entity.Bookmark;
import com.linkvault.entity.Tag;
import com.linkvault.repository.BookmarkRepository;
import com.linkvault.repository.TagRepository;
import com.linkvault.service.BookmarkSearchCriteria;
import com.linkvault.service.BookmarkService;
import com.linkvault.service.CollectionService;

@SpringBootTest
@Transactional
@EnabledIfEnvironmentVariable(named = "RUN_POSTGRES_INTEGRATION", matches = "true")
class BookmarkPostgresIntegrationTest {

    @Autowired
    private BookmarkRepository bookmarkRepository;

    @Autowired
    private TagRepository tagRepository;

    @Autowired
    private BookmarkService bookmarkService;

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
    void deletingCollectionPreservesBookmarkAndMovesItToInbox() {
        CreateCollectionRequest collectionRequest = new CreateCollectionRequest();
        collectionRequest.setName("Integration collection");
        var collection = collectionService.create(collectionRequest);

        CreateBookmarkRequest bookmarkRequest = new CreateBookmarkRequest();
        bookmarkRequest.setUrl("https://integration.example/collection-bookmark");
        bookmarkRequest.setCollectionId(collection.id());
        var createdBookmark = bookmarkService.create(bookmarkRequest);

        assertThat(bookmarkService.getById(createdBookmark.id()).collectionId())
                .isEqualTo(collection.id());

        collectionService.delete(collection.id());
        entityManager.flush();
        entityManager.clear();

        assertThat(bookmarkRepository.findById(createdBookmark.id())).isPresent();
        assertThat(bookmarkService.getById(createdBookmark.id()).collectionId()).isNull();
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
