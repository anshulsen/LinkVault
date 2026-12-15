CREATE EXTENSION IF NOT EXISTS pg_trgm;

DROP INDEX IF EXISTS idx_bookmarks_created_at;
CREATE INDEX idx_bookmarks_created_at_id_desc
    ON bookmarks (created_at DESC, id DESC);

CREATE INDEX idx_bookmarks_title_trgm
    ON bookmarks USING GIN (LOWER(title) gin_trgm_ops);

CREATE INDEX idx_bookmarks_url_trgm
    ON bookmarks USING GIN (LOWER(url) gin_trgm_ops);

CREATE INDEX idx_bookmarks_description_trgm
    ON bookmarks USING GIN (LOWER(description) gin_trgm_ops);
