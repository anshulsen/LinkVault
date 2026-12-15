package com.linkvault.service;

import java.util.List;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.linkvault.dto.CollectionPageResponse;
import com.linkvault.dto.CollectionResponse;
import com.linkvault.dto.CreateCollectionRequest;
import com.linkvault.dto.UpdateCollectionRequest;
import com.linkvault.entity.BookmarkCollection;
import com.linkvault.exception.BadRequestException;
import com.linkvault.exception.ResourceNotFoundException;
import com.linkvault.repository.BookmarkCollectionRepository;

@Service
public class CollectionService {

    public static final int DEFAULT_PAGE_SIZE = 20;
    public static final int MAX_PAGE_SIZE = 100;
    private static final int MAX_NAME_LENGTH = 120;

    private final BookmarkCollectionRepository collectionRepository;

    public CollectionService(BookmarkCollectionRepository collectionRepository) {
        this.collectionRepository = collectionRepository;
    }

    @Transactional(readOnly = true)
    public CollectionPageResponse list(int pageNumber, int pageSize) {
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
        Page<BookmarkCollection> collectionPage = collectionRepository.findAll(pageable);
        List<CollectionResponse> items = collectionPage.getContent().stream()
                .map(this::toResponse)
                .toList();

        return new CollectionPageResponse(
                items,
                collectionPage.getNumber(),
                collectionPage.getSize(),
                collectionPage.getTotalElements(),
                collectionPage.getTotalPages()
        );
    }

    @Transactional(readOnly = true)
    public CollectionResponse getById(UUID id) {
        return toResponse(findCollection(id));
    }

    @Transactional
    public CollectionResponse create(CreateCollectionRequest request) {
        String name = normalizeName(request.getName());
        BookmarkCollection collection = new BookmarkCollection();
        collection.setName(name);
        collection.setDescription(request.getDescription());
        return toResponse(collectionRepository.saveAndFlush(collection));
    }

    @Transactional
    public CollectionResponse update(UUID id, UpdateCollectionRequest request) {
        BookmarkCollection collection = findCollection(id);
        String name = normalizeName(request.getName());

        collection.setName(name);
        collection.setDescription(request.getDescription());
        return toResponse(collectionRepository.saveAndFlush(collection));
    }

    @Transactional
    public void delete(UUID id) {
        collectionRepository.delete(findCollection(id));
    }

    private BookmarkCollection findCollection(UUID id) {
        return collectionRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Collection not found: " + id));
    }

    private String normalizeName(String name) {
        if (name == null) {
            throw new BadRequestException("name must not be blank.");
        }

        String trimmedName = name.strip();
        if (trimmedName.isBlank()) {
            throw new BadRequestException("name must not be blank.");
        }
        if (trimmedName.codePointCount(0, trimmedName.length()) > MAX_NAME_LENGTH) {
            throw new BadRequestException("name must be at most " + MAX_NAME_LENGTH + " characters.");
        }
        return trimmedName;
    }

    private CollectionResponse toResponse(BookmarkCollection collection) {
        return new CollectionResponse(
                collection.getId(),
                collection.getName(),
                collection.getDescription(),
                collection.getCreatedAt(),
                collection.getUpdatedAt()
        );
    }
}
