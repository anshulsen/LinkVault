package com.linkvault.dto;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public record BookmarkResponse(
        UUID id,
        String url,
        String title,
        String description,
        String domain,
        String imageUrl,
        boolean isFavorite,
        UUID collectionId,
        List<BookmarkTagResponse> tags,
        Instant createdAt,
        Instant updatedAt
) {
}
