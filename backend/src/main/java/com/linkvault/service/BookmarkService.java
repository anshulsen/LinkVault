package com.linkvault.service;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Objects;
import java.util.UUID;

import org.hibernate.exception.ConstraintViolationException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import com.linkvault.dto.BookmarkPageResponse;
import com.linkvault.dto.BookmarkResponse;
import com.linkvault.dto.CreateBookmarkRequest;
import com.linkvault.dto.UpdateBookmarkRequest;
import com.linkvault.exception.DuplicateBookmarkException;
import com.linkvault.url.BookmarkUrlIdentity;

@Service
public class BookmarkService {

    private final BookmarkPersistenceService persistenceService;
    private final BookmarkUrlValidator urlValidator;
    private final BookmarkMetadataExtractor metadataExtractor;

    public BookmarkService(
            BookmarkPersistenceService persistenceService,
            BookmarkUrlValidator urlValidator,
            BookmarkMetadataExtractor metadataExtractor
    ) {
        this.persistenceService = persistenceService;
        this.urlValidator = urlValidator;
        this.metadataExtractor = metadataExtractor;
    }

    public BookmarkPageResponse list(int pageNumber, int pageSize, String ownerId) {
        return persistenceService.list(pageNumber, pageSize, ownerId);
    }

    public BookmarkPageResponse list(
            int pageNumber,
            int pageSize,
            BookmarkSearchCriteria criteria,
            String ownerId
    ) {
        return persistenceService.list(pageNumber, pageSize, criteria, ownerId);
    }

    public BookmarkResponse getById(UUID id, String ownerId) {
        return persistenceService.getById(id, ownerId);
    }

    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public BookmarkResponse create(CreateBookmarkRequest request, String ownerId) {
        urlValidator.validate(request.getUrl());
        BookmarkUrlIdentity urlIdentity = BookmarkUrlIdentity.from(request.getUrl());
        BookmarkMetadata metadata = safelyExtract(request.getUrl());
        String domain = domainFor(request.getUrl(), metadata);
        String title = request.getTitle() != null ? request.getTitle() : metadata.title();
        String description = request.getDescription() != null
                ? request.getDescription()
                : metadata.description();

        try {
            return persistenceService.create(
                    request,
                    urlIdentity,
                    title,
                    description,
                    domain,
                    metadata.imageUrl(),
                    ownerId
            );
        } catch (DataIntegrityViolationException exception) {
            throw translateFingerprintConflict(exception, ownerId, urlIdentity);
        }
    }

    @Transactional(propagation = Propagation.NOT_SUPPORTED)
    public BookmarkResponse update(UUID id, UpdateBookmarkRequest request, String ownerId) {
        String previousUrl = persistenceService.getUrl(id, ownerId);
        urlValidator.validate(request.getUrl());
        boolean urlChanged = !Objects.equals(previousUrl, request.getUrl());
        BookmarkUrlIdentity urlIdentity = BookmarkUrlIdentity.from(request.getUrl());

        BookmarkMetadata metadata = urlChanged
                ? safelyExtract(request.getUrl())
                : BookmarkMetadata.unavailable(domainFor(request.getUrl(), null));
        String domain = domainFor(request.getUrl(), metadata);
        String title = request.getTitle() != null
                ? request.getTitle()
                : urlChanged ? metadata.title() : null;
        String description = request.getDescription() != null
                ? request.getDescription()
                : urlChanged ? metadata.description() : null;

        try {
            return persistenceService.update(
                    id,
                    previousUrl,
                    urlIdentity,
                    request,
                    title,
                    description,
                    domain,
                    metadata.imageUrl(),
                    urlChanged,
                    ownerId
            );
        } catch (DataIntegrityViolationException exception) {
            throw translateFingerprintConflict(exception, ownerId, urlIdentity);
        }
    }

    public void delete(UUID id, String ownerId) {
        persistenceService.delete(id, ownerId);
    }

    private RuntimeException translateFingerprintConflict(
            DataIntegrityViolationException exception,
            String ownerId,
            BookmarkUrlIdentity identity
    ) {
        Throwable cause = exception;
        while (cause != null) {
            if (cause instanceof ConstraintViolationException violation
                    && "uq_bookmarks_owner_url_fingerprint".equals(violation.getConstraintName())) {
                try {
                    return new DuplicateBookmarkException(
                            persistenceService.findByFingerprint(ownerId, identity.fingerprint())
                    );
                } catch (RuntimeException lookupFailure) {
                    return new DuplicateBookmarkException(null);
                }
            }
            cause = cause.getCause();
        }
        return exception;
    }

    private BookmarkMetadata safelyExtract(String url) {
        try {
            BookmarkMetadata metadata = metadataExtractor.extract(url);
            return metadata == null ? BookmarkMetadata.unavailable(domainFor(url, null)) : metadata;
        } catch (RuntimeException ignored) {
            return BookmarkMetadata.unavailable(domainFor(url, null));
        }
    }

    private String domainFor(String url, BookmarkMetadata metadata) {
        String domain = metadata != null && metadata.domain() != null
                ? metadata.domain()
                : null;
        if (domain == null) {
            try {
                domain = new URI(url).getHost();
            } catch (URISyntaxException | NullPointerException ignored) {
                return null;
            }
        }
        if (domain.length() > 253) {
            return null;
        }
        return domain.toLowerCase(java.util.Locale.ROOT);
    }
}
