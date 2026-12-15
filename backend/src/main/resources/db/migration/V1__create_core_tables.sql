CREATE TABLE collections (
    id UUID PRIMARY KEY,
    name VARCHAR(120) NOT NULL,
    description TEXT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT chk_collections_name_nonblank CHECK (LENGTH(BTRIM(name)) > 0)
);

CREATE TABLE bookmarks (
    id UUID PRIMARY KEY,
    url TEXT NOT NULL,
    title VARCHAR(500),
    description TEXT,
    domain VARCHAR(253),
    is_favorite BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    collection_id UUID,
    CONSTRAINT chk_bookmarks_url_nonblank CHECK (LENGTH(BTRIM(url)) > 0),
    CONSTRAINT fk_bookmarks_collection
        FOREIGN KEY (collection_id)
        REFERENCES collections (id)
        ON DELETE SET NULL
);

CREATE TABLE tags (
    id UUID PRIMARY KEY,
    name VARCHAR(100) NOT NULL,
    CONSTRAINT chk_tags_name_trimmed CHECK (name = BTRIM(name) AND name <> '')
);

CREATE UNIQUE INDEX uq_tags_name_ci ON tags (LOWER(name));

CREATE TABLE bookmark_tags (
    bookmark_id UUID NOT NULL,
    tag_id UUID NOT NULL,
    CONSTRAINT pk_bookmark_tags PRIMARY KEY (bookmark_id, tag_id),
    CONSTRAINT fk_bookmark_tags_bookmark
        FOREIGN KEY (bookmark_id)
        REFERENCES bookmarks (id)
        ON DELETE CASCADE,
    CONSTRAINT fk_bookmark_tags_tag
        FOREIGN KEY (tag_id)
        REFERENCES tags (id)
        ON DELETE CASCADE
);

CREATE INDEX idx_bookmarks_collection_id ON bookmarks (collection_id);
CREATE INDEX idx_bookmarks_created_at ON bookmarks (created_at DESC);
CREATE INDEX idx_bookmark_tags_tag_id ON bookmark_tags (tag_id);
