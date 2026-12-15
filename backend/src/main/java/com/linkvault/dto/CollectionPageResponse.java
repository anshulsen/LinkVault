package com.linkvault.dto;

import java.util.List;

public record CollectionPageResponse(
        List<CollectionResponse> items,
        int page,
        int size,
        long totalElements,
        int totalPages
) {
}
