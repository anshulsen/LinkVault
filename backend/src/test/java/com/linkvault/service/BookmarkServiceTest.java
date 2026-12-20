package com.linkvault.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.data.jpa.domain.Specification;

import com.linkvault.dto.BookmarkPageResponse;
import com.linkvault.dto.CreateBookmarkRequest;
import com.linkvault.dto.UpdateBookmarkRequest;
import com.linkvault.entity.Bookmark;
import com.linkvault.entity.BookmarkCollection;
import com.linkvault.entity.Tag;
import com.linkvault.exception.BadRequestException;
import com.linkvault.exception.DuplicateBookmarkException;
import com.linkvault.exception.ResourceNotFoundException;
import com.linkvault.repository.BookmarkCollectionRepository;
import com.linkvault.repository.BookmarkRepository;
import com.linkvault.repository.TagRepository;

class BookmarkServiceTest {

    private static final String OWNER_ID = "test-owner";

    private BookmarkRepository bookmarkRepository;
    private BookmarkCollectionRepository collectionRepository;
    private TagRepository tagRepository;
    private BookmarkPersistenceService persistenceService;

    @BeforeEach
    void setUp() {
        bookmarkRepository = mock(BookmarkRepository.class);
        collectionRepository = mock(BookmarkCollectionRepository.class);
        tagRepository = mock(TagRepository.class);
        persistenceService = new BookmarkPersistenceService(
                bookmarkRepository,
                collectionRepository,
                tagRepository
        );
    }

    @Test
    void listUsesRequestedPageAndDeterministicCreatedAtThenIdDescendingSort() {
        when(bookmarkRepository.findAll(any(Specification.class), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(), PageRequest.of(0, 20), 0));

        BookmarkPageResponse response = persistenceService.list(0, 20, OWNER_ID);

        assertThat(response.page()).isZero();
        assertThat(response.size()).isEqualTo(20);
        verify(bookmarkRepository).findAll(
                any(Specification.class),
                org.mockito.ArgumentMatchers.<Pageable>argThat(pageable ->
                pageable.getPageNumber() == 0
                        && pageable.getPageSize() == 20
                        && pageable.getSort().getOrderFor("createdAt") != null
                        && pageable.getSort().getOrderFor("createdAt").getDirection() == Sort.Direction.DESC
                        && pageable.getSort().getOrderFor("id") != null
                        && pageable.getSort().getOrderFor("id").getDirection() == Sort.Direction.DESC
                        && pageable.getSort().stream().map(Sort.Order::getProperty)
                        .toList().equals(List.of("createdAt", "id"))
                )
        );
    }

    @Test
    void listRejectsInvalidPagination() {
        assertThatThrownBy(() -> persistenceService.list(-1, 20, OWNER_ID))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> persistenceService.list(0, 101, OWNER_ID))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> persistenceService.list(0, 0, OWNER_ID))
                .isInstanceOf(BadRequestException.class);
    }

    @Test
    void createResolvesAndAssignsCollectionAndTags() {
        UUID collectionId = UUID.randomUUID();
        UUID tagId = UUID.randomUUID();
        BookmarkCollection collection = mock(BookmarkCollection.class);
        Tag tag = mock(Tag.class);
        when(collection.getId()).thenReturn(collectionId);
        when(tag.getId()).thenReturn(tagId);
        when(tag.getName()).thenReturn("Java");
        when(collectionRepository.findByIdAndOwnerId(collectionId, OWNER_ID)).thenReturn(Optional.of(collection));
        when(tagRepository.findAllByOwnerIdAndIdIn(OWNER_ID, Set.of(tagId))).thenReturn(List.of(tag));
        when(bookmarkRepository.saveAndFlush(any(Bookmark.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        CreateBookmarkRequest request = new CreateBookmarkRequest();
        request.setUrl("https://example.com/article");
        request.setCollectionId(collectionId);
        request.setTagIds(List.of(tagId));

        var response = persistenceService.create(
                request,
                com.linkvault.url.BookmarkUrlIdentity.from(request.getUrl()),
                "Spring Boot",
                "Framework description",
                "example.com",
                "https://example.com/preview.png",
                OWNER_ID);

        assertThat(response.title()).isEqualTo("Spring Boot");
        assertThat(response.description()).isEqualTo("Framework description");
        assertThat(response.imageUrl()).isEqualTo("https://example.com/preview.png");
        assertThat(response.collectionId()).isEqualTo(collectionId);
        assertThat(response.tags()).extracting(tagResponse -> tagResponse.id()).containsExactly(tagId);
        assertThat(response.isFavorite()).isFalse();
    }

    @Test
    void duplicateUrlReturnsExistingBookmarkAndItsCollection() {
        UUID existingId = UUID.randomUUID();
        UUID collectionId = UUID.randomUUID();
        String existingUrl = "https://example.com/";
        var identity = com.linkvault.url.BookmarkUrlIdentity.from("HTTPS://EXAMPLE.COM:443");
        BookmarkCollection collection = mock(BookmarkCollection.class);
        when(collection.getId()).thenReturn(collectionId);
        Bookmark existing = new Bookmark();
        existing.setUrl(existingUrl);
        existing.setUrlIdentity(identity.canonicalUrl());
        existing.setUrlFingerprint(identity.fingerprint());
        existing.setCollection(collection);
        existing.setId(existingId);
        when(bookmarkRepository.findByOwnerIdAndUrlFingerprint(OWNER_ID, identity.fingerprint())).thenReturn(Optional.of(existing));

        CreateBookmarkRequest request = new CreateBookmarkRequest();
        request.setUrl("HTTPS://EXAMPLE.COM:443");

        assertThatThrownBy(() -> persistenceService.create(
                request,
                identity,
                null,
                null,
                "example.com",
                null,
                OWNER_ID))
                .isInstanceOfSatisfying(DuplicateBookmarkException.class, exception -> {
                    assertThat(exception.getExistingBookmark().id()).isEqualTo(existingId);
                    assertThat(exception.getExistingBookmark().url()).isEqualTo(existingUrl);
                    assertThat(exception.getExistingBookmark().collectionId()).isEqualTo(collectionId);
                });

        verify(bookmarkRepository, never()).saveAndFlush(any(Bookmark.class));
    }

    @Test
    void updateRejectsUrlAlreadyOwnedByAnotherBookmarkBeforeChangingRelationships() {
        UUID bookmarkId = UUID.randomUUID();
        UUID duplicateId = UUID.randomUUID();
        Bookmark current = new Bookmark();
        current.setUrl("https://old.example/");
        Bookmark duplicate = new Bookmark();
        duplicate.setId(duplicateId);
        duplicate.setUrl("https://existing.example/path");
        var identity = com.linkvault.url.BookmarkUrlIdentity.from(duplicate.getUrl());
        duplicate.setUrlIdentity(identity.canonicalUrl());
        duplicate.setUrlFingerprint(identity.fingerprint());
        when(bookmarkRepository.findByIdForUpdateAndOwnerId(bookmarkId, OWNER_ID)).thenReturn(Optional.of(current));
        when(bookmarkRepository.findByOwnerIdAndUrlFingerprintAndIdNot(OWNER_ID, identity.fingerprint(), bookmarkId))
                .thenReturn(Optional.of(duplicate));

        UpdateBookmarkRequest request = new UpdateBookmarkRequest();
        request.setUrl("https://EXISTING.example:443/path");
        request.setIsFavorite(false);

        assertThatThrownBy(() -> persistenceService.update(
                bookmarkId,
                "https://old.example/",
                com.linkvault.url.BookmarkUrlIdentity.from(request.getUrl()),
                request,
                null,
                null,
                "existing.example",
                null,
                true,
                OWNER_ID)).isInstanceOfSatisfying(DuplicateBookmarkException.class, exception ->
                assertThat(exception.getExistingBookmark().id()).isEqualTo(duplicateId));

        assertThat(current.getUrl()).isEqualTo("https://old.example/");
        verify(bookmarkRepository, never()).saveAndFlush(any(Bookmark.class));
    }

    @Test
    void getByIdReturnsExistingCollectionId() {
        UUID bookmarkId = UUID.randomUUID();
        UUID collectionId = UUID.randomUUID();
        BookmarkCollection collection = mock(BookmarkCollection.class);
        when(collection.getId()).thenReturn(collectionId);
        Bookmark bookmark = new Bookmark();
        bookmark.setUrl("https://example.com/article");
        bookmark.setCollection(collection);
        when(bookmarkRepository.findByIdAndOwnerId(bookmarkId, OWNER_ID)).thenReturn(Optional.of(bookmark));

        var response = persistenceService.getById(bookmarkId, OWNER_ID);

        assertThat(response.collectionId()).isEqualTo(collectionId);
    }

    @Test
    void updateWithInboxAndNoTagsClearsOptionalFieldsAndRelationships() {
        UUID bookmarkId = UUID.randomUUID();
        Bookmark bookmark = new Bookmark();
        bookmark.setUrl("https://old.example/");
        bookmark.setTitle("Old title");
        bookmark.setDescription("Old description");
        bookmark.setDomain("old.example");
        bookmark.setCollection(mock(BookmarkCollection.class));
        bookmark.getTags().add(mock(Tag.class));
        when(bookmarkRepository.findByIdForUpdateAndOwnerId(bookmarkId, OWNER_ID)).thenReturn(Optional.of(bookmark));
        when(tagRepository.findAllByOwnerIdAndIdIn(OWNER_ID, List.of())).thenReturn(List.of());
        when(bookmarkRepository.saveAndFlush(any(Bookmark.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));

        UpdateBookmarkRequest request = new UpdateBookmarkRequest();
        request.setUrl("https://new.example/");
        request.setIsFavorite(false);
        request.setTagIds(List.of());

        var response = persistenceService.update(
                bookmarkId,
                "https://old.example/",
                com.linkvault.url.BookmarkUrlIdentity.from(request.getUrl()),
                request,
                null,
                null,
                "new.example",
                null,
                true,
                OWNER_ID);

        assertThat(bookmark.getUrl()).isEqualTo("https://new.example/");
        assertThat(bookmark.getTitle()).isNull();
        assertThat(bookmark.getDescription()).isNull();
        assertThat(bookmark.getDomain()).isEqualTo("new.example");
        assertThat(bookmark.getCollection()).isNull();
        assertThat(bookmark.getTags()).isEmpty();
        assertThat(response.collectionId()).isNull();
        assertThat(response.tags()).isEmpty();
    }

    @Test
    void updateDoesNotMutateBookmarkWhenAnyRequestedTagIsMissing() {
        UUID bookmarkId = UUID.randomUUID();
        UUID newCollectionId = UUID.randomUUID();
        UUID missingTagId = UUID.randomUUID();
        BookmarkCollection currentCollection = mock(BookmarkCollection.class);
        BookmarkCollection requestedCollection = mock(BookmarkCollection.class);
        Tag currentTag = mock(Tag.class);
        Bookmark bookmark = new Bookmark();
        bookmark.setUrl("https://original.example/");
        bookmark.setTitle("Original");
        bookmark.setCollection(currentCollection);
        bookmark.getTags().add(currentTag);

        when(bookmarkRepository.findByIdForUpdateAndOwnerId(bookmarkId, OWNER_ID)).thenReturn(Optional.of(bookmark));
        when(collectionRepository.findByIdAndOwnerId(newCollectionId, OWNER_ID)).thenReturn(Optional.of(requestedCollection));
        when(tagRepository.findAllByOwnerIdAndIdIn(OWNER_ID, List.of(missingTagId))).thenReturn(List.of());

        UpdateBookmarkRequest request = new UpdateBookmarkRequest();
        request.setUrl("https://replacement.example/");
        request.setTitle("Replacement");
        request.setIsFavorite(true);
        request.setCollectionId(newCollectionId);
        request.setTagIds(List.of(missingTagId));

        assertThatThrownBy(() -> persistenceService.update(
                bookmarkId,
                "https://original.example/",
                com.linkvault.url.BookmarkUrlIdentity.from(request.getUrl()),
                request,
                request.getTitle(),
                request.getDescription(),
                "replacement.example",
                null,
                true, OWNER_ID))
                .isInstanceOf(ResourceNotFoundException.class);

        assertThat(bookmark.getUrl()).isEqualTo("https://original.example/");
        assertThat(bookmark.getTitle()).isEqualTo("Original");
        assertThat(bookmark.getCollection()).isSameAs(currentCollection);
        assertThat(bookmark.getTags()).containsExactly(currentTag);
        verify(bookmarkRepository, never()).saveAndFlush(any(Bookmark.class));
    }


}
