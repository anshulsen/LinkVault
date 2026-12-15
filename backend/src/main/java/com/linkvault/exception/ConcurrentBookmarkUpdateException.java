package com.linkvault.exception;

public class ConcurrentBookmarkUpdateException extends RuntimeException {

    public ConcurrentBookmarkUpdateException() {
        super("Bookmark changed while the update was being prepared.");
    }
}
