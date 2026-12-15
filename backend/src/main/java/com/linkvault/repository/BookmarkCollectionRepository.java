package com.linkvault.repository;

import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.linkvault.entity.BookmarkCollection;

public interface BookmarkCollectionRepository extends JpaRepository<BookmarkCollection, UUID> {
}
