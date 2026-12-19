package db.migration;

import java.sql.Connection;
import java.sql.PreparedStatement;
import java.sql.ResultSet;
import java.sql.Statement;
import java.util.ArrayList;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import org.flywaydb.core.api.FlywayException;
import org.flywaydb.core.api.migration.BaseJavaMigration;
import org.flywaydb.core.api.migration.Context;

import com.linkvault.url.BookmarkUrlIdentity;

/** Backfills canonical URL identities before enforcing global uniqueness. */
public class V5__prevent_duplicate_bookmarks extends BaseJavaMigration {

    @Override
    public void migrate(Context context) throws Exception {
        Connection connection = context.getConnection();
        List<BookmarkUrl> bookmarks = readBookmarks(connection);
        Map<String, List<BookmarkUrl>> byIdentity = new LinkedHashMap<>();
        Map<UUID, BookmarkUrlIdentity> identities = new LinkedHashMap<>();
        List<String> invalidUrls = new ArrayList<>();

        for (BookmarkUrl bookmark : bookmarks) {
            try {
                BookmarkUrlIdentity identity = BookmarkUrlIdentity.from(bookmark.url());
                identities.put(bookmark.id(), identity);
                byIdentity.computeIfAbsent(identity.canonicalUrl(), ignored -> new ArrayList<>()).add(bookmark);
            } catch (IllegalArgumentException exception) {
                invalidUrls.add("id=" + bookmark.id() + " url=" + bookmark.url());
            }
        }

        List<String> collisions = byIdentity.values().stream()
                .filter(group -> group.size() > 1)
                .map(group -> group.stream()
                        .map(bookmark -> "id=" + bookmark.id() + " url=" + bookmark.url())
                        .reduce((left, right) -> left + "; " + right)
                        .orElse(""))
                .toList();

        if (!invalidUrls.isEmpty() || !collisions.isEmpty()) {
            StringBuilder report = new StringBuilder(
                    "V5 cannot enforce URL uniqueness. No existing bookmarks were deleted or merged. "
                            + "Resolve the listed records manually, then rerun the migration."
            );
            if (!collisions.isEmpty()) {
                report.append(" Normalized URL collisions: ").append(String.join(" | ", collisions)).append('.');
            }
            if (!invalidUrls.isEmpty()) {
                report.append(" URLs that cannot be normalized: ")
                        .append(String.join("; ", invalidUrls)).append('.');
            }
            throw new FlywayException(report.toString());
        }

        try (Statement statement = connection.createStatement()) {
            statement.execute("ALTER TABLE bookmarks ADD COLUMN url_identity TEXT");
            statement.execute("ALTER TABLE bookmarks ADD COLUMN url_fingerprint CHAR(64)");
        }

        try (PreparedStatement update = connection.prepareStatement(
                "UPDATE bookmarks SET url_identity = ?, url_fingerprint = ? WHERE id = ?")) {
            for (BookmarkUrl bookmark : bookmarks) {
                BookmarkUrlIdentity identity = identities.get(bookmark.id());
                update.setString(1, identity.canonicalUrl());
                update.setString(2, identity.fingerprint());
                update.setObject(3, bookmark.id());
                update.addBatch();
            }
            update.executeBatch();
        }

        try (Statement statement = connection.createStatement()) {
            statement.execute("ALTER TABLE bookmarks ALTER COLUMN url_identity SET NOT NULL");
            statement.execute("ALTER TABLE bookmarks ALTER COLUMN url_fingerprint SET NOT NULL");
            statement.execute("CREATE UNIQUE INDEX uq_bookmarks_url_fingerprint "
                    + "ON bookmarks (url_fingerprint)");
        }
    }

    private List<BookmarkUrl> readBookmarks(Connection connection) throws Exception {
        List<BookmarkUrl> bookmarks = new ArrayList<>();
        try (PreparedStatement query = connection.prepareStatement("SELECT id, url FROM bookmarks ORDER BY id");
             ResultSet result = query.executeQuery()) {
            while (result.next()) {
                bookmarks.add(new BookmarkUrl(result.getObject("id", UUID.class), result.getString("url")));
            }
        }
        return bookmarks;
    }

    private record BookmarkUrl(UUID id, String url) {
    }
}
