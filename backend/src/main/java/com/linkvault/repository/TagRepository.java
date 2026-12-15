package com.linkvault.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;

import com.linkvault.entity.Tag;

public interface TagRepository extends JpaRepository<Tag, UUID> {

    @Query("select tag from Tag tag order by lower(tag.name), tag.name")
    List<Tag> findAllSortedByNameIgnoreCase();
}
