package com.linkvault.dto;

import java.util.List;

public record BookmarkPageResponse(
        List<BookmarkResponse> items,
        int page,
        int size,
        long totalElements,
        int totalPages
) {
}
