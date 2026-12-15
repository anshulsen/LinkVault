package com.linkvault.service;

import java.util.ArrayList;
import java.util.LinkedHashSet;
import java.util.List;
import java.util.UUID;

import com.linkvault.exception.BadRequestException;

public record BookmarkSearchCriteria(
        String query,
        UUID collectionId,
        boolean inboxOnly,
        Boolean favorite,
        List<UUID> tagIds
) {

    public static final int MAX_QUERY_LENGTH = 200;
    public static final int MAX_TAG_FILTERS = 20;

    public BookmarkSearchCriteria {
        tagIds = tagIds == null ? List.of() : List.copyOf(tagIds);
    }

    public static BookmarkSearchCriteria from(
            String query,
            String collectionIdValue,
            Boolean favorite,
            List<UUID> tagIds
    ) {
        String normalizedQuery = query == null || query.isBlank() ? null : query.strip();
        if (normalizedQuery != null && normalizedQuery.codePointCount(0, normalizedQuery.length()) > MAX_QUERY_LENGTH) {
            throw new BadRequestException("q must be at most " + MAX_QUERY_LENGTH + " characters.");
        }

        UUID collectionId = null;
        boolean inboxOnly = false;
        if (collectionIdValue != null) {
            if (collectionIdValue.isBlank()) {
                throw new BadRequestException("collectionId must be a UUID or 'inbox'.");
            }
            if (collectionIdValue.equalsIgnoreCase("inbox")) {
                inboxOnly = true;
            } else {
                try {
                    collectionId = UUID.fromString(collectionIdValue);
                } catch (IllegalArgumentException exception) {
                    throw new BadRequestException("collectionId must be a UUID or 'inbox'.");
                }
                if (!collectionId.toString().equalsIgnoreCase(collectionIdValue)) {
                    throw new BadRequestException("collectionId must be a UUID or 'inbox'.");
                }
            }
        }

        if (tagIds != null) {
            if (tagIds.size() > MAX_TAG_FILTERS) {
                throw new BadRequestException("tagIds must contain at most " + MAX_TAG_FILTERS + " values.");
            }
            if (tagIds.stream().anyMatch(id -> id == null)) {
                throw new BadRequestException("tagIds must not contain null values.");
            }
            tagIds = new ArrayList<>(new LinkedHashSet<>(tagIds));
        }

        return new BookmarkSearchCriteria(normalizedQuery, collectionId, inboxOnly, favorite, tagIds);
    }

    public static BookmarkSearchCriteria none() {
        return new BookmarkSearchCriteria(null, null, false, null, List.of());
    }
}
