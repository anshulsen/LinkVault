package com.linkvault.service;

import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

import com.linkvault.entity.Bookmark;
import com.linkvault.exception.ConcurrentBookmarkUpdateException;
import com.linkvault.repository.BookmarkCollectionRepository;
import com.linkvault.repository.BookmarkRepository;
import com.linkvault.repository.TagRepository;

class BookmarkPersistenceServiceTest {

    private BookmarkRepository bookmarkRepository;
    private BookmarkPersistenceService persistenceService;

    @BeforeEach
    void setUp() {
        bookmarkRepository = mock(BookmarkRepository.class);
        persistenceService = new BookmarkPersistenceService(
                bookmarkRepository,
                mock(BookmarkCollectionRepository.class),
                mock(TagRepository.class)
        );
    }

    @Test
    void rejectsStaleUpdateAfterLoadingBookmarkWithWriteLock() {
        UUID id = UUID.randomUUID();
        Bookmark current = new Bookmark();
        current.setUrl("https://another.example/new-url");
        when(bookmarkRepository.findByIdForUpdate(id)).thenReturn(Optional.of(current));

        assertThatThrownBy(() -> persistenceService.update(
                id,
                "https://example.com/old-url",
                com.linkvault.url.BookmarkUrlIdentity.from("https://example.com/old-url"),
                new com.linkvault.dto.UpdateBookmarkRequest(),
                null,
                null,
                null,
                null,
                true
        )).isInstanceOf(ConcurrentBookmarkUpdateException.class);

        verify(bookmarkRepository).findByIdForUpdate(id);
        verify(bookmarkRepository, never()).saveAndFlush(current);
    }
}
