package com.linkvault.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import jakarta.persistence.LockModeType;
import org.springframework.data.jpa.repository.EntityGraph;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.JpaSpecificationExecutor;
import org.springframework.data.jpa.repository.Lock;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.linkvault.entity.Bookmark;

public interface BookmarkRepository extends JpaRepository<Bookmark, UUID>, JpaSpecificationExecutor<Bookmark> {

    @EntityGraph(attributePaths = {"tags", "collection"})
    @Query("select distinct bookmark from Bookmark bookmark where bookmark.id in :ids")
    List<Bookmark> findPageWithRelationships(@Param("ids") Collection<UUID> ids);

    @Lock(LockModeType.PESSIMISTIC_WRITE)
    @Query("select bookmark from Bookmark bookmark where bookmark.id = :id")
    Optional<Bookmark> findByIdForUpdate(@Param("id") UUID id);

    Optional<Bookmark> findByUrlFingerprint(String urlFingerprint);

    Optional<Bookmark> findByUrlFingerprintAndIdNot(String urlFingerprint, UUID id);
}
