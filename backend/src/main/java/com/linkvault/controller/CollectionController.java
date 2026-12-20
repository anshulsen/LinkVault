package com.linkvault.controller;

import java.net.URI;
import java.security.Principal;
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

import com.linkvault.dto.CollectionPageResponse;
import com.linkvault.dto.CollectionResponse;
import com.linkvault.dto.CreateCollectionRequest;
import com.linkvault.dto.UpdateCollectionRequest;
import com.linkvault.service.CollectionService;

@RestController
@RequestMapping("/api/collections")
public class CollectionController {

    private final CollectionService collectionService;

    public CollectionController(CollectionService collectionService) {
        this.collectionService = collectionService;
    }

    @GetMapping
    public CollectionPageResponse list(
            @RequestParam(defaultValue = "0") int page,
            @RequestParam(defaultValue = "20") int size,
            Principal principal
    ) {
        return collectionService.list(page, size, principal.getName());
    }

    @GetMapping("/{id}")
    public CollectionResponse getById(@PathVariable UUID id, Principal principal) {
        return collectionService.getById(id, principal.getName());
    }

    @PostMapping
    public ResponseEntity<CollectionResponse> create(
            @Valid @RequestBody CreateCollectionRequest request,
            Principal principal
    ) {
        CollectionResponse response = collectionService.create(request, principal.getName());
        return ResponseEntity.created(URI.create("/api/collections/" + response.id())).body(response);
    }

    @PutMapping("/{id}")
    public CollectionResponse update(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateCollectionRequest request,
            Principal principal
    ) {
        return collectionService.update(id, request, principal.getName());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id, Principal principal) {
        collectionService.delete(id, principal.getName());
        return ResponseEntity.noContent().build();
    }
}
