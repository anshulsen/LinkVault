package com.linkvault.service;

import java.util.List;
import java.util.UUID;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.linkvault.dto.BookmarkTagResponse;
import com.linkvault.dto.CreateTagRequest;
import com.linkvault.exception.ResourceNotFoundException;
import com.linkvault.entity.Tag;
import com.linkvault.exception.BadRequestException;
import com.linkvault.repository.TagRepository;

@Service
public class TagService {

    private final TagRepository tagRepository;

    public TagService(TagRepository tagRepository) {
        this.tagRepository = tagRepository;
    }

    @Transactional(readOnly = true)
    public List<BookmarkTagResponse> list(String ownerId) {
        return tagRepository.findAllSortedByNameIgnoreCase(ownerId).stream()
                .map(tag -> new BookmarkTagResponse(tag.getId(), tag.getName()))
                .toList();
    }

    @Transactional(readOnly = true)
    public BookmarkTagResponse getById(UUID id, String ownerId) {
        Tag tag = tagRepository.findByIdAndOwnerId(id, ownerId)
                .orElseThrow(() -> new ResourceNotFoundException("Tag not found: " + id));
        return new BookmarkTagResponse(tag.getId(), tag.getName());
    }

    @Transactional
    public BookmarkTagResponse create(CreateTagRequest request, String ownerId) {
        String name = normalizeName(request.getName());
        Tag tag = new Tag();
        tag.setOwnerId(ownerId);
        tag.setName(name);
        Tag saved = tagRepository.saveAndFlush(tag);
        return new BookmarkTagResponse(saved.getId(), saved.getName());
    }

    private String normalizeName(String name) {
        if (name == null) {
            throw new BadRequestException("name must not be blank.");
        }
        String normalized = name.strip();
        if (normalized.isBlank()) {
            throw new BadRequestException("name must not be blank.");
        }
        if (normalized.codePointCount(0, normalized.length()) > 100) {
            throw new BadRequestException("name must be at most 100 characters.");
        }
        return normalized;
    }
}
