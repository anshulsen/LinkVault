package com.linkvault.service;

import java.util.ArrayList;
import java.util.List;
import java.util.Locale;

import jakarta.persistence.criteria.Join;
import jakarta.persistence.criteria.Predicate;
import jakarta.persistence.criteria.Root;
import jakarta.persistence.criteria.Subquery;
import org.springframework.data.jpa.domain.Specification;

import com.linkvault.entity.Bookmark;
import com.linkvault.entity.Tag;

public final class BookmarkSpecifications {

    private static final char LIKE_ESCAPE = '\\';

    private BookmarkSpecifications() {
    }

    public static Specification<Bookmark> matching(BookmarkSearchCriteria criteria, String ownerId) {
        return (root, query, builder) -> {
            List<Predicate> predicates = new ArrayList<>();
            predicates.add(builder.equal(root.get("ownerId"), ownerId));

            if (criteria.query() != null) {
                String pattern = "%" + escapeLike(criteria.query().toLowerCase(Locale.ROOT)) + "%";
                predicates.add(builder.or(
                        builder.like(builder.lower(root.get("title")), pattern, LIKE_ESCAPE),
                        builder.like(builder.lower(root.get("url")), pattern, LIKE_ESCAPE),
                        builder.like(builder.lower(root.get("description")), pattern, LIKE_ESCAPE)
                ));
            }

            if (criteria.inboxOnly()) {
                predicates.add(root.get("collection").isNull());
            } else if (criteria.collectionId() != null) {
                predicates.add(builder.equal(root.get("collection").get("id"), criteria.collectionId()));
            }

            if (criteria.favorite() != null) {
                predicates.add(builder.equal(root.get("isFavorite"), criteria.favorite()));
            }

            if (!criteria.tagIds().isEmpty()) {
                Subquery<Integer> tagMatch = query.subquery(Integer.class);
                Root<Bookmark> correlatedBookmark = tagMatch.correlate(root);
                Join<Bookmark, Tag> tag = correlatedBookmark.join("tags");
                tagMatch.select(builder.literal(1))
                        .where(
                                builder.equal(tag.get("ownerId"), ownerId),
                                tag.get("id").in(criteria.tagIds())
                        );
                predicates.add(builder.exists(tagMatch));
            }

            return builder.and(predicates.toArray(Predicate[]::new));
        };
    }

    static String escapeLike(String value) {
        return value.replace("\\", "\\\\")
                .replace("%", "\\%")
                .replace("_", "\\_");
    }
}
