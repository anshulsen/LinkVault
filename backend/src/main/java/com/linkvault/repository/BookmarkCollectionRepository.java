package com.linkvault.repository;

import java.util.Optional;
import java.util.UUID;

import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;

import com.linkvault.entity.BookmarkCollection;

public interface BookmarkCollectionRepository extends JpaRepository<BookmarkCollection, UUID> {

    Page<BookmarkCollection> findAllByOwnerId(String ownerId, Pageable pageable);

    Optional<BookmarkCollection> findByIdAndOwnerId(UUID id, String ownerId);
}
