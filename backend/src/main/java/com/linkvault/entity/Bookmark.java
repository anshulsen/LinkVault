package com.linkvault.entity;

import java.time.Instant;
import java.util.LinkedHashSet;
import java.util.Set;
import java.util.UUID;

import jakarta.persistence.Column;
import jakarta.persistence.Entity;
import jakarta.persistence.FetchType;
import jakarta.persistence.GeneratedValue;
import jakarta.persistence.Id;
import jakarta.persistence.JoinColumn;
import jakarta.persistence.JoinTable;
import jakarta.persistence.ManyToMany;
import jakarta.persistence.ManyToOne;
import jakarta.persistence.PrePersist;
import jakarta.persistence.PreUpdate;
import jakarta.persistence.Table;
import org.hibernate.annotations.Generated;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.annotations.UuidGenerator;
import org.hibernate.generator.EventType;
import org.hibernate.type.SqlTypes;

import com.linkvault.url.BookmarkUrlIdentity;

@Entity
@Table(name = "bookmarks")
public class Bookmark {

    @Id
    @GeneratedValue
    @UuidGenerator
    private UUID id;

    @Column(name = "owner_id", nullable = false, columnDefinition = "TEXT")
    private String ownerId;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String url;

    @Column(name = "url_identity", nullable = false, columnDefinition = "TEXT")
    private String urlIdentity;

    @JdbcTypeCode(SqlTypes.CHAR)
    @Column(name = "url_fingerprint", nullable = false, length = 64, columnDefinition = "CHAR(64)")
    private String urlFingerprint;

    @Column(length = 500)
    private String title;

    @Column(columnDefinition = "TEXT")
    private String description;

    @Column(length = 253)
    private String domain;

    @Column(name = "image_url", columnDefinition = "TEXT")
    private String imageUrl;

    @Column(name = "is_favorite", nullable = false)
    private boolean isFavorite = false;

    @Generated(event = EventType.INSERT)
    @Column(name = "created_at", nullable = false, insertable = false, updatable = false)
    private Instant createdAt;

    @Generated(event = {EventType.INSERT, EventType.UPDATE})
    @Column(name = "updated_at", nullable = false, insertable = false, updatable = false)
    private Instant updatedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "collection_id")
    private BookmarkCollection collection;

    @ManyToMany(fetch = FetchType.LAZY)
    @JoinTable(
            name = "bookmark_tags",
            joinColumns = @JoinColumn(name = "bookmark_id", nullable = false),
            inverseJoinColumns = @JoinColumn(name = "tag_id", nullable = false)
    )
    private Set<Tag> tags = new LinkedHashSet<>();

    @PrePersist
    @PreUpdate
    void synchronizeUrlIdentity() {
        if (url != null) {
            BookmarkUrlIdentity identity = BookmarkUrlIdentity.from(url);
            urlIdentity = identity.canonicalUrl();
            urlFingerprint = identity.fingerprint();
        }
    }

    public UUID getId() {
        return id;
    }

    public void setId(UUID id) {
        this.id = id;
    }

    public String getOwnerId() {
        return ownerId;
    }

    public void setOwnerId(String ownerId) {
        this.ownerId = ownerId;
    }

    public String getUrl() {
        return url;
    }

    public void setUrl(String url) {
        this.url = url;
    }

    public String getUrlIdentity() {
        return urlIdentity;
    }

    public void setUrlIdentity(String urlIdentity) {
        this.urlIdentity = urlIdentity;
    }

    public String getUrlFingerprint() {
        return urlFingerprint;
    }

    public void setUrlFingerprint(String urlFingerprint) {
        this.urlFingerprint = urlFingerprint;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getDomain() {
        return domain;
    }

    public void setDomain(String domain) {
        this.domain = domain;
    }

    public String getImageUrl() {
        return imageUrl;
    }

    public void setImageUrl(String imageUrl) {
        this.imageUrl = imageUrl;
    }

    public boolean isFavorite() {
        return isFavorite;
    }

    public void setFavorite(boolean favorite) {
        isFavorite = favorite;
    }

    public Instant getCreatedAt() {
        return createdAt;
    }

    public Instant getUpdatedAt() {
        return updatedAt;
    }

    public BookmarkCollection getCollection() {
        return collection;
    }

    public void setCollection(BookmarkCollection collection) {
        this.collection = collection;
    }

    public Set<Tag> getTags() {
        return tags;
    }
}
