package com.linkvault.exception;

import com.linkvault.dto.BookmarkResponse;

public class DuplicateBookmarkException extends RuntimeException {

    private final BookmarkResponse existingBookmark;

    public DuplicateBookmarkException(BookmarkResponse existingBookmark) {
        super("A bookmark with this URL already exists.");
        this.existingBookmark = existingBookmark;
    }

    public BookmarkResponse getExistingBookmark() {
        return existingBookmark;
    }
}
