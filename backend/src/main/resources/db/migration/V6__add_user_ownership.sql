-- Existing single-user development/test records remain owned by this sentinel account.
-- They are not automatically assigned to any Clerk user; data owners must be explicitly
-- remapped before preserving these records in a multi-user deployment.
ALTER TABLE bookmarks ADD COLUMN owner_id TEXT;
ALTER TABLE collections ADD COLUMN owner_id TEXT;
ALTER TABLE tags ADD COLUMN owner_id TEXT;

UPDATE bookmarks SET owner_id = 'development-owner';
UPDATE collections SET owner_id = 'development-owner';
UPDATE tags SET owner_id = 'development-owner';

ALTER TABLE bookmark_tags ADD COLUMN owner_id TEXT;
UPDATE bookmark_tags link
SET owner_id = bookmark.owner_id
FROM bookmarks bookmark
WHERE bookmark.id = link.bookmark_id;

ALTER TABLE bookmarks ALTER COLUMN owner_id SET NOT NULL;
ALTER TABLE collections ALTER COLUMN owner_id SET NOT NULL;
ALTER TABLE tags ALTER COLUMN owner_id SET NOT NULL;
ALTER TABLE bookmark_tags ALTER COLUMN owner_id SET NOT NULL;

ALTER TABLE bookmarks
    ADD CONSTRAINT uq_bookmarks_owner_id UNIQUE (owner_id, id);
ALTER TABLE collections
    ADD CONSTRAINT uq_collections_owner_id UNIQUE (owner_id, id);
ALTER TABLE tags
    ADD CONSTRAINT uq_tags_owner_id UNIQUE (owner_id, id);

DROP INDEX uq_bookmarks_url_fingerprint;
CREATE UNIQUE INDEX uq_bookmarks_owner_url_fingerprint
    ON bookmarks (owner_id, url_fingerprint);

DROP INDEX uq_tags_name_ci;
CREATE UNIQUE INDEX uq_tags_owner_name_ci
    ON tags (owner_id, LOWER(name));

ALTER TABLE bookmarks DROP CONSTRAINT fk_bookmarks_collection;
ALTER TABLE bookmarks
    ADD CONSTRAINT fk_bookmarks_owner_collection
    FOREIGN KEY (owner_id, collection_id)
    REFERENCES collections (owner_id, id)
    ON DELETE SET NULL (collection_id);

ALTER TABLE bookmark_tags DROP CONSTRAINT fk_bookmark_tags_bookmark;
ALTER TABLE bookmark_tags DROP CONSTRAINT fk_bookmark_tags_tag;
ALTER TABLE bookmark_tags
    ADD CONSTRAINT fk_bookmark_tags_owner_bookmark
    FOREIGN KEY (owner_id, bookmark_id)
    REFERENCES bookmarks (owner_id, id)
    ON DELETE CASCADE;
ALTER TABLE bookmark_tags
    ADD CONSTRAINT fk_bookmark_tags_owner_tag
    FOREIGN KEY (owner_id, tag_id)
    REFERENCES tags (owner_id, id)
    ON DELETE CASCADE;

-- Hibernate's many-to-many join writes only bookmark_id and tag_id. Derive owner_id
-- from the bookmark, then let the composite foreign keys reject cross-owner tags.
CREATE FUNCTION set_bookmark_tags_owner_id() RETURNS trigger AS $$
BEGIN
    SELECT owner_id INTO NEW.owner_id
    FROM bookmarks
    WHERE id = NEW.bookmark_id;
    RETURN NEW;
END;
$$ LANGUAGE plpgsql;

CREATE TRIGGER trg_bookmark_tags_set_owner_id
    BEFORE INSERT OR UPDATE OF bookmark_id, tag_id ON bookmark_tags
    FOR EACH ROW EXECUTE FUNCTION set_bookmark_tags_owner_id();

CREATE INDEX idx_bookmarks_owner_created_at
    ON bookmarks (owner_id, created_at DESC, id DESC);
CREATE INDEX idx_bookmarks_owner_collection_id
    ON bookmarks (owner_id, collection_id);
CREATE INDEX idx_collections_owner_created_at
    ON collections (owner_id, created_at DESC, id DESC);
