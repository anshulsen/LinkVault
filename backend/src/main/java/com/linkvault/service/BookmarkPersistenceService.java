package com.linkvault.service;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.linkvault.dto.BookmarkPageResponse;
import com.linkvault.dto.BookmarkResponse;
import com.linkvault.dto.BookmarkTagResponse;
import com.linkvault.dto.CreateBookmarkRequest;
import com.linkvault.dto.UpdateBookmarkRequest;
import com.linkvault.entity.Bookmark;
import com.linkvault.entity.BookmarkCollection;
import com.linkvault.entity.Tag;
import com.linkvault.exception.BadRequestException;
import com.linkvault.exception.ConcurrentBookmarkUpdateException;
import com.linkvault.exception.DuplicateBookmarkException;
import com.linkvault.exception.ResourceNotFoundException;
import com.linkvault.repository.BookmarkCollectionRepository;
import com.linkvault.repository.BookmarkRepository;
import com.linkvault.repository.TagRepository;
import com.linkvault.url.BookmarkUrlIdentity;

@Service
public class BookmarkPersistenceService {

    public static final int DEFAULT_PAGE_SIZE = 20;
    public static final int MAX_PAGE_SIZE = 100;

    private final BookmarkRepository bookmarkRepository;
    private final BookmarkCollectionRepository collectionRepository;
    private final TagRepository tagRepository;

    public BookmarkPersistenceService(
            BookmarkRepository bookmarkRepository,
            BookmarkCollectionRepository collectionRepository,
            TagRepository tagRepository
    ) {
        this.bookmarkRepository = bookmarkRepository;
        this.collectionRepository = collectionRepository;
        this.tagRepository = tagRepository;
    }

    @Transactional(readOnly = true)
    public BookmarkPageResponse list(int pageNumber, int pageSize, String ownerId) {
        return list(pageNumber, pageSize, BookmarkSearchCriteria.none(), ownerId);
    }

    @Transactional(readOnly = true)
    public BookmarkPageResponse list(
            int pageNumber,
            int pageSize,
            BookmarkSearchCriteria criteria,
            String ownerId
    ) {
        if (pageNumber < 0) {
            throw new BadRequestException("page must be zero or greater.");
        }
        if (pageSize < 1 || pageSize > MAX_PAGE_SIZE) {
            throw new BadRequestException("size must be between 1 and " + MAX_PAGE_SIZE + ".");
        }

        Pageable pageable = PageRequest.of(
                pageNumber,
                pageSize,
                Sort.by(Sort.Direction.DESC, "createdAt")
                        .and(Sort.by(Sort.Direction.DESC, "id"))
        );
        Page<Bookmark> bookmarkPage = bookmarkRepository.findAll(
                BookmarkSpecifications.matching(criteria == null ? BookmarkSearchCriteria.none() : criteria, ownerId),
                pageable
        );
        List<UUID> pageIds = bookmarkPage.getContent().stream().map(Bookmark::getId).toList();
        Map<UUID, Bookmark> bookmarksById = new LinkedHashMap<>();
        if (!pageIds.isEmpty()) {
            for (Bookmark bookmark : bookmarkRepository.findPageWithRelationships(ownerId, pageIds)) {
                bookmarksById.put(bookmark.getId(), bookmark);
            }
        }
        List<BookmarkResponse> items = pageIds.stream()
                .map(bookmarksById::get)
                .map(this::toResponse)
                .toList();

        return new BookmarkPageResponse(
                items,
                bookmarkPage.getNumber(),
                bookmarkPage.getSize(),
                bookmarkPage.getTotalElements(),
                bookmarkPage.getTotalPages()
        );
    }

    @Transactional(readOnly = true)
    public BookmarkResponse getById(UUID id, String ownerId) {
        return toResponse(findBookmark(id, ownerId));
    }

    @Transactional(readOnly = true)
    public String getUrl(UUID id, String ownerId) {
        return findBookmark(id, ownerId).getUrl();
    }

    @Transactional
    public BookmarkResponse create(
            CreateBookmarkRequest request,
            BookmarkUrlIdentity urlIdentity,
            String title,
            String description,
            String domain,
            String imageUrl,
            String ownerId
    ) {
        assertNoDuplicate(ownerId, urlIdentity, null);
        RelationshipReferences references = resolveRelationships(ownerId, request.getCollectionId(), request.getTagIds());
        Bookmark bookmark = new Bookmark();
        bookmark.setOwnerId(ownerId);
        bookmark.setUrl(request.getUrl());
        bookmark.setUrlIdentity(urlIdentity.canonicalUrl());
        bookmark.setUrlFingerprint(urlIdentity.fingerprint());
        bookmark.setTitle(title);
        bookmark.setDescription(description);
        bookmark.setDomain(domain);
        bookmark.setImageUrl(imageUrl);
        bookmark.setFavorite(request.getIsFavorite());
        bookmark.setCollection(references.collection());
        bookmark.getTags().addAll(references.tags());
        return toResponse(bookmarkRepository.saveAndFlush(bookmark));
    }

    @Transactional
    public BookmarkResponse update(
            UUID id,
            String expectedUrl,
            BookmarkUrlIdentity urlIdentity,
            UpdateBookmarkRequest request,
            String title,
            String description,
            String domain,
            String imageUrl,
            boolean urlChanged,
            String ownerId
    ) {
        Bookmark bookmark = bookmarkRepository.findByIdForUpdateAndOwnerId(id, ownerId)
                .orElseThrow(() -> new ResourceNotFoundException("Bookmark not found: " + id));
        if (!java.util.Objects.equals(bookmark.getUrl(), expectedUrl)) {
            throw new ConcurrentBookmarkUpdateException();
        }
        assertNoDuplicate(ownerId, urlIdentity, id);
        RelationshipReferences references = resolveRelationships(ownerId, request.getCollectionId(), request.getTagIds());

        bookmark.setUrl(request.getUrl());
        bookmark.setUrlIdentity(urlIdentity.canonicalUrl());
        bookmark.setUrlFingerprint(urlIdentity.fingerprint());
        bookmark.setTitle(title);
        bookmark.setDescription(description);
        bookmark.setDomain(domain);
        if (urlChanged) {
            bookmark.setImageUrl(imageUrl);
        }
        bookmark.setFavorite(request.getIsFavorite());
        bookmark.setCollection(references.collection());
        bookmark.getTags().clear();
        bookmark.getTags().addAll(references.tags());

        return toResponse(bookmarkRepository.saveAndFlush(bookmark));
    }

    @Transactional
    public void delete(UUID id, String ownerId) {
        bookmarkRepository.delete(findBookmark(id, ownerId));
    }

    @Transactional(readOnly = true)
    public BookmarkResponse findByFingerprint(String ownerId, String fingerprint) {
        Bookmark duplicate = bookmarkRepository.findByOwnerIdAndUrlFingerprint(ownerId, fingerprint)
                .orElseThrow(() -> new IllegalStateException("Conflicting bookmark could not be found."));
        return toResponse(duplicate);
    }

    private void assertNoDuplicate(String ownerId, BookmarkUrlIdentity identity, UUID excludedId) {
        Optional<Bookmark> duplicate = excludedId == null
                ? bookmarkRepository.findByOwnerIdAndUrlFingerprint(ownerId, identity.fingerprint())
                : bookmarkRepository.findByOwnerIdAndUrlFingerprintAndIdNot(ownerId, identity.fingerprint(), excludedId);
        duplicate.filter(bookmark -> identity.canonicalUrl().equals(bookmark.getUrlIdentity()))
                .ifPresent(bookmark -> {
                    throw new DuplicateBookmarkException(toResponse(bookmark));
                });
    }

    private Bookmark findBookmark(UUID id, String ownerId) {
        return bookmarkRepository.findByIdAndOwnerId(id, ownerId)
                .orElseThrow(() -> new ResourceNotFoundException("Bookmark not found: " + id));
    }

    private RelationshipReferences resolveRelationships(String ownerId, UUID collectionId, List<UUID> tagIds) {
        Optional<BookmarkCollection> collection = collectionId == null
                ? Optional.empty()
                : collectionRepository.findByIdAndOwnerId(collectionId, ownerId);

        Set<UUID> requestedTagIds = new LinkedHashSet<>();
        if (tagIds != null) {
            if (tagIds.stream().anyMatch(id -> id == null)) {
                throw new BadRequestException("tagIds must not contain null values.");
            }
            requestedTagIds.addAll(tagIds);
        }

        Map<UUID, Tag> tagsById = new LinkedHashMap<>();
        for (Tag tag : tagRepository.findAllByOwnerIdAndIdIn(ownerId, requestedTagIds)) {
            tagsById.put(tag.getId(), tag);
        }

        if (collectionId != null && collection.isEmpty()) {
            throw new ResourceNotFoundException("Collection not found: " + collectionId);
        }

        List<UUID> missingTagIds = new ArrayList<>(requestedTagIds);
        missingTagIds.removeAll(tagsById.keySet());
        if (!missingTagIds.isEmpty()) {
            throw new ResourceNotFoundException("Tag not found: " + missingTagIds.getFirst());
        }

        return new RelationshipReferences(collection.orElse(null), new LinkedHashSet<>(tagsById.values()));
    }

    private BookmarkResponse toResponse(Bookmark bookmark) {
        List<BookmarkTagResponse> tags = bookmark.getTags().stream()
                .sorted(Comparator.comparing(Tag::getName, String.CASE_INSENSITIVE_ORDER))
                .map(tag -> new BookmarkTagResponse(tag.getId(), tag.getName()))
                .toList();
        UUID collectionId = bookmark.getCollection() == null ? null : bookmark.getCollection().getId();

        return new BookmarkResponse(
                bookmark.getId(),
                bookmark.getUrl(),
                bookmark.getTitle(),
                bookmark.getDescription(),
                bookmark.getDomain(),
                bookmark.getImageUrl(),
                bookmark.isFavorite(),
                collectionId,
                tags,
                bookmark.getCreatedAt(),
                bookmark.getUpdatedAt()
        );
    }

    private record RelationshipReferences(BookmarkCollection collection, Set<Tag> tags) {
    }
}
