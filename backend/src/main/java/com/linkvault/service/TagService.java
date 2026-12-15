package com.linkvault.service;

import java.util.List;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import com.linkvault.dto.BookmarkTagResponse;
import com.linkvault.repository.TagRepository;

@Service
public class TagService {

    private final TagRepository tagRepository;

    public TagService(TagRepository tagRepository) {
        this.tagRepository = tagRepository;
    }

    @Transactional(readOnly = true)
    public List<BookmarkTagResponse> list() {
        return tagRepository.findAllSortedByNameIgnoreCase().stream()
                .map(tag -> new BookmarkTagResponse(tag.getId(), tag.getName()))
                .toList();
    }
}
