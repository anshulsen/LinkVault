package com.linkvault.controller;

import java.net.URI;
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
            @RequestParam(defaultValue = "20") int size
    ) {
        return collectionService.list(page, size);
    }

    @GetMapping("/{id}")
    public CollectionResponse getById(@PathVariable UUID id) {
        return collectionService.getById(id);
    }

    @PostMapping
    public ResponseEntity<CollectionResponse> create(@Valid @RequestBody CreateCollectionRequest request) {
        CollectionResponse response = collectionService.create(request);
        return ResponseEntity.created(URI.create("/api/collections/" + response.id())).body(response);
    }

    @PutMapping("/{id}")
    public CollectionResponse update(
            @PathVariable UUID id,
            @Valid @RequestBody UpdateCollectionRequest request
    ) {
        return collectionService.update(id, request);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        collectionService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
