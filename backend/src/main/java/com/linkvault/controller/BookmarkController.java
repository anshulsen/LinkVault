package com.linkvault.controller;

import java.net.URI;
import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import com.linkvault.dto.BookmarkPageResponse;
import com.linkvault.dto.BookmarkResponse;
import com.linkvault.dto.CreateBookmarkRequest;
import com.linkvault.dto.UpdateBookmarkRequest;
import com.linkvault.service.BookmarkSearchCriteria;
import com.linkvault.service.BookmarkService;

@RestController
@RequestMapping("/api/bookmarks")
public class BookmarkController {

    private final BookmarkService bookmarkService;

    public BookmarkController(BookmarkService bookmarkService) {
        this.bookmarkService = bookmarkService;
    }

    @GetMapping
    public BookmarkPageResponse list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            @RequestParam(required = false) String q,
            @RequestParam(required = false) String collectionId,
            @RequestParam(required = false) Boolean favorite,
            @RequestParam(required = false) List<UUID> tagIds
    ) {
        BookmarkSearchCriteria criteria = BookmarkSearchCriteria.from(q, collectionId, favorite, tagIds);
        return bookmarkService.list(page, size, criteria);
    }

    @GetMapping("/{id}")
    public BookmarkResponse getById(@PathVariable UUID id) {
        return bookmarkService.getById(id);
    }

    @PostMapping
    public ResponseEntity<BookmarkResponse> create(@Valid @RequestBody CreateBookmarkRequest request) {
        BookmarkResponse response = bookmarkService.create(request);
        return ResponseEntity.created(URI.create("/api/bookmarks/" + response.id())).body(response);
    }

    @PutMapping("/{id}")
    public BookmarkResponse update(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateBookmarkRequest request
    ) {
        return bookmarkService.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        bookmarkService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
