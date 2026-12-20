package com.linkvault.controller;

import java.net.URI;
import java.security.Principal;
import java.util.List;
import java.util.UUID;

import jakarta.validation.Valid;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import com.linkvault.dto.BookmarkTagResponse;
import com.linkvault.dto.CreateTagRequest;
import com.linkvault.service.TagService;

@RestController
@RequestMapping("/api/tags")
public class TagController {

    private final TagService tagService;

    public TagController(TagService tagService) {
        this.tagService = tagService;
    }

    @GetMapping
    public List<BookmarkTagResponse> list(Principal principal) {
        return tagService.list(principal.getName());
    }

    @GetMapping("/{id}")
    public BookmarkTagResponse getById(@PathVariable UUID id, Principal principal) {
        return tagService.getById(id, principal.getName());
    }

    @PostMapping
    public ResponseEntity<BookmarkTagResponse> create(
            @Valid @RequestBody CreateTagRequest request,
            Principal principal
    ) {
        BookmarkTagResponse response = tagService.create(request, principal.getName());
        return ResponseEntity.created(URI.create("/api/tags/" + response.id())).body(response);
    }
}
