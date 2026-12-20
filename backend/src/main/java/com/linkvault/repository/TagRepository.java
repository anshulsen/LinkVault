package com.linkvault.repository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import com.linkvault.entity.Tag;

public interface TagRepository extends JpaRepository<Tag, UUID> {

    @Query("select tag from Tag tag where tag.ownerId = :ownerId order by lower(tag.name), tag.name")
    List<Tag> findAllSortedByNameIgnoreCase(@Param("ownerId") String ownerId);

    List<Tag> findAllByOwnerIdAndIdIn(String ownerId, Collection<UUID> ids);

    Optional<Tag> findByIdAndOwnerId(UUID id, String ownerId);
}
