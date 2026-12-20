package com.linkvault.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.data.domain.PageImpl;
import org.springframework.data.domain.PageRequest;
import org.springframework.data.domain.Pageable;
import org.springframework.data.domain.Sort;

import com.linkvault.dto.CollectionPageResponse;
import com.linkvault.dto.CreateCollectionRequest;
import com.linkvault.dto.UpdateCollectionRequest;
import com.linkvault.entity.BookmarkCollection;
import com.linkvault.exception.BadRequestException;
import com.linkvault.exception.ResourceNotFoundException;
import com.linkvault.repository.BookmarkCollectionRepository;

class CollectionServiceTest {

    private static final String OWNER_ID = "test-owner";

    private BookmarkCollectionRepository collectionRepository;
    private CollectionService collectionService;

    @BeforeEach
    void setUp() {
        collectionRepository = mock(BookmarkCollectionRepository.class);
        collectionService = new CollectionService(collectionRepository);
    }

    @Test
    void listUsesDefaultSizeAndStableCreatedAtThenIdDescendingSort() {
        when(collectionRepository.findAllByOwnerId(org.mockito.ArgumentMatchers.eq(OWNER_ID), any(Pageable.class)))
                .thenReturn(new PageImpl<>(List.of(), PageRequest.of(0, 20), 0));

        CollectionPageResponse response = collectionService.list(0, 20, OWNER_ID);

        assertThat(response.page()).isZero();
        assertThat(response.size()).isEqualTo(20);
        verify(collectionRepository).findAllByOwnerId(org.mockito.ArgumentMatchers.eq(OWNER_ID), org.mockito.ArgumentMatchers.<Pageable>argThat(pageable ->
                pageable.getPageNumber() == 0
                        && pageable.getPageSize() == 20
                        && pageable.getSort().stream().map(Sort.Order::getProperty)
                        .toList().equals(List.of("createdAt", "id"))
                        && pageable.getSort().getOrderFor("createdAt").getDirection() == Sort.Direction.DESC
                        && pageable.getSort().getOrderFor("id").getDirection() == Sort.Direction.DESC
        ));
    }

    @Test
    void listRejectsInvalidPagination() {
        assertThatThrownBy(() -> collectionService.list(-1, 20, OWNER_ID))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> collectionService.list(0, 0, OWNER_ID))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> collectionService.list(0, 101, OWNER_ID))
                .isInstanceOf(BadRequestException.class);
        verify(collectionRepository, never()).findAllByOwnerId(org.mockito.ArgumentMatchers.eq(OWNER_ID), any(Pageable.class));
    }

    @Test
    void createTrimsNameAndAllowsDuplicateNames() {
        BookmarkCollection saved = new BookmarkCollection();
        saved.setName("Reading");
        when(collectionRepository.saveAndFlush(any(BookmarkCollection.class))).thenReturn(saved);

        CreateCollectionRequest request = new CreateCollectionRequest();
        request.setName("  Reading  ");

        var response = collectionService.create(request, OWNER_ID);
        var duplicateResponse = collectionService.create(request, OWNER_ID);

        assertThat(response.name()).isEqualTo("Reading");
        assertThat(duplicateResponse.name()).isEqualTo("Reading");
        verify(collectionRepository, org.mockito.Mockito.times(2)).saveAndFlush(
                org.mockito.ArgumentMatchers.argThat(collection -> collection.getName().equals("Reading")));
    }

    @Test
    void createAcceptsNameAtDatabaseLimit() {
        String name = "x".repeat(120);
        when(collectionRepository.saveAndFlush(any(BookmarkCollection.class)))
                .thenAnswer(invocation -> invocation.getArgument(0));
        CreateCollectionRequest request = new CreateCollectionRequest();
        request.setName(name);

        assertThat(collectionService.create(request, OWNER_ID).name()).hasSize(120);
    }

    @Test
    void createRejectsBlankAndOverlongNames() {
        CreateCollectionRequest blank = new CreateCollectionRequest();
        blank.setName("   \t");
        CreateCollectionRequest overlong = new CreateCollectionRequest();
        overlong.setName("x".repeat(121));

        assertThatThrownBy(() -> collectionService.create(blank, OWNER_ID))
                .isInstanceOf(BadRequestException.class);
        assertThatThrownBy(() -> collectionService.create(overlong, OWNER_ID))
                .isInstanceOf(BadRequestException.class);
        verify(collectionRepository, never()).saveAndFlush(any(BookmarkCollection.class));
    }

    @Test
    void updateReplacesNameAndDescription() {
        UUID id = UUID.randomUUID();
        BookmarkCollection collection = new BookmarkCollection();
        collection.setName("Old name");
        collection.setDescription("Old description");
        when(collectionRepository.findByIdAndOwnerId(id, OWNER_ID)).thenReturn(Optional.of(collection));
        when(collectionRepository.saveAndFlush(collection)).thenReturn(collection);

        UpdateCollectionRequest request = new UpdateCollectionRequest();
        request.setName("  New name ");
        request.setDescription(null);

        var response = collectionService.update(id, request, OWNER_ID);

        assertThat(response.name()).isEqualTo("New name");
        assertThat(response.description()).isNull();
        assertThat(collection.getDescription()).isNull();
    }

    @Test
    void getUpdateAndDeleteReturnNotFoundForMissingCollection() {
        UUID id = UUID.randomUUID();
        when(collectionRepository.findByIdAndOwnerId(id, OWNER_ID)).thenReturn(Optional.empty());
        UpdateCollectionRequest request = new UpdateCollectionRequest();
        request.setName("Name");

        assertThatThrownBy(() -> collectionService.getById(id, OWNER_ID))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> collectionService.update(id, request, OWNER_ID))
                .isInstanceOf(ResourceNotFoundException.class);
        assertThatThrownBy(() -> collectionService.delete(id, OWNER_ID))
                .isInstanceOf(ResourceNotFoundException.class);
        verify(collectionRepository, never()).delete(any(BookmarkCollection.class));
    }

    @Test
    void deleteDelegatesCollectionDeletionWithoutEditingBookmarks() {
        UUID id = UUID.randomUUID();
        BookmarkCollection collection = new BookmarkCollection();
        when(collectionRepository.findByIdAndOwnerId(id, OWNER_ID)).thenReturn(Optional.of(collection));

        collectionService.delete(id, OWNER_ID);

        verify(collectionRepository).delete(collection);
    }
}
