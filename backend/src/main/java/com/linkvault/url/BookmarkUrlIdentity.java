package com.linkvault.url;

import java.net.URI;
import java.net.URISyntaxException;
import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.security.NoSuchAlgorithmException;
import java.util.HexFormat;
import java.util.Locale;

/**
 * The stable identity used to decide whether two bookmark URLs are duplicates.
 * The submitted URL remains unchanged for display and navigation.
 */
public record BookmarkUrlIdentity(String canonicalUrl, String fingerprint) {

    public static BookmarkUrlIdentity from(String value) {
        try {
            URI uri = new URI(value);
            String scheme = uri.getScheme();
            String host = uri.getHost();
            if (!uri.isAbsolute() || scheme == null || host == null || uri.getRawUserInfo() != null) {
                throw new IllegalArgumentException("A valid absolute HTTP(S) URL is required.");
            }

            scheme = scheme.toLowerCase(Locale.ROOT);
            if (!scheme.equals("http") && !scheme.equals("https")) {
                throw new IllegalArgumentException("Only HTTP and HTTPS URLs can be normalized.");
            }

            host = host.toLowerCase(Locale.ROOT);
            int port = uri.getPort();
            if ((scheme.equals("http") && port == 80) || (scheme.equals("https") && port == 443)) {
                port = -1;
            }

            StringBuilder canonical = new StringBuilder(scheme).append("://");
            if (host.indexOf(':') >= 0 && !host.startsWith("[")) {
                canonical.append('[').append(host).append(']');
            } else {
                canonical.append(host);
            }
            if (port >= 0) canonical.append(':').append(port);

            String path = uri.getRawPath();
            canonical.append(path == null || path.isEmpty() ? "/" : path);
            if (uri.getRawQuery() != null) canonical.append('?').append(uri.getRawQuery());
            if (uri.getRawFragment() != null) canonical.append('#').append(uri.getRawFragment());

            String canonicalUrl = canonical.toString();
            return new BookmarkUrlIdentity(canonicalUrl, sha256(canonicalUrl));
        } catch (URISyntaxException exception) {
            throw new IllegalArgumentException("A valid absolute HTTP(S) URL is required.", exception);
        }
    }

    private static String sha256(String value) {
        try {
            byte[] digest = MessageDigest.getInstance("SHA-256")
                    .digest(value.getBytes(StandardCharsets.UTF_8));
            return HexFormat.of().formatHex(digest);
        } catch (NoSuchAlgorithmException exception) {
            throw new IllegalStateException("SHA-256 is unavailable.", exception);
        }
    }
}
