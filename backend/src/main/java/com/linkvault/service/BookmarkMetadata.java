package com.linkvault.service;

public record BookmarkMetadata(
        String title,
        String description,
        String domain,
        String imageUrl
) {

    public static BookmarkMetadata unavailable(String domain) {
        return new BookmarkMetadata(null, null, domain, null);
    }
}
