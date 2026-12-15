package com.linkvault.service;

import java.io.ByteArrayInputStream;
import java.net.InetAddress;
import java.net.URI;
import java.net.URISyntaxException;
import java.util.List;
import java.util.Locale;

import org.jsoup.Jsoup;
import org.jsoup.nodes.Document;
import org.jsoup.nodes.Element;
import org.springframework.stereotype.Component;

@Component
public class BookmarkMetadataExtractor {

    static final int MAX_REDIRECTS = 5;
    static final java.time.Duration MAX_FETCH_DURATION = MetadataFetchDeadline.DEFAULT_DURATION;
    private static final int MAX_RESPONSE_BYTES = SafeMetadataHttpTransport.MAX_RESPONSE_BYTES;
    private static final List<Integer> REDIRECT_STATUSES = List.of(301, 302, 303, 307, 308);

    private final BookmarkUrlValidator urlValidator;
    private final PublicAddressPolicy addressPolicy;
    private final MetadataHttpTransport transport;

    public BookmarkMetadataExtractor(
            BookmarkUrlValidator urlValidator,
            PublicAddressPolicy addressPolicy,
            MetadataHttpTransport transport
    ) {
        this.urlValidator = urlValidator;
        this.addressPolicy = addressPolicy;
        this.transport = transport;
    }

    public BookmarkMetadata extract(String submittedUrl) {
        String domain = getDomain(submittedUrl);
        MetadataFetchDeadline deadline = MetadataFetchDeadline.start();
        try {
            urlValidator.validate(submittedUrl);
            URI currentUri = new URI(submittedUrl);
            int redirects = 0;

            while (true) {
                deadline.check();
                InetAddress[] pinnedAddresses = addressPolicy.resolveAndValidate(currentUri, deadline);
                deadline.check();
                MetadataHttpResponse response = transport.get(currentUri, pinnedAddresses, deadline);

                if (REDIRECT_STATUSES.contains(response.statusCode())) {
                    if (redirects >= MAX_REDIRECTS || response.location() == null
                            || response.location().isBlank()) {
                        return BookmarkMetadata.unavailable(domain);
                    }
                    URI redirectUri = currentUri.resolve(new URI(response.location().strip()));
                    urlValidator.validate(redirectUri.toString());
                    currentUri = redirectUri;
                    redirects++;
                    continue;
                }

                if (response.statusCode() < 200 || response.statusCode() >= 300
                        || !isHtml(response.contentType())) {
                    return BookmarkMetadata.unavailable(domain);
                }

                byte[] body = response.body();
                if (body.length > MAX_RESPONSE_BYTES) {
                    return BookmarkMetadata.unavailable(domain);
                }
                Document document = Jsoup.parse(
                        new ByteArrayInputStream(body),
                        null,
                        currentUri.toString()
                );

                return new BookmarkMetadata(
                        truncateTitle(firstNonBlank(
                                findMetaContent(document, "og:title", "twitter:title"),
                                document.title()
                        )),
                        firstNonBlank(
                                findMetaContent(document, "og:description"),
                                findMetaContent(document, "description")
                        ),
                        domain,
                        findImageUrl(document, currentUri)
                );
            }
        } catch (Exception ignored) {
            return BookmarkMetadata.unavailable(domain);
        }
    }

    private String findImageUrl(Document document, URI pageUri) {
        String image = findMetaContent(document, "og:image");
        if (image == null) {
            return null;
        }
        try {
            URI imageUri = pageUri.resolve(new URI(image));
            urlValidator.validate(imageUri.toString());
            return imageUri.toASCIIString();
        } catch (URISyntaxException | RuntimeException ignored) {
            return null;
        }
    }

    private static String findMetaContent(Document document, String... keys) {
        for (String expected : keys) {
            for (Element meta : document.select("meta")) {
                String property = clean(meta.attr("property"));
                String name = clean(meta.attr("name"));
                if ((property != null && property.equalsIgnoreCase(expected))
                        || (name != null && name.equalsIgnoreCase(expected))) {
                    String content = clean(meta.attr("content"));
                    if (content != null) {
                        return content;
                    }
                }
            }
        }
        return null;
    }

    private static String firstNonBlank(String preferred, String fallback) {
        String cleanedPreferred = clean(preferred);
        return cleanedPreferred != null ? cleanedPreferred : clean(fallback);
    }

    private static String truncateTitle(String value) {
        if (value == null || value.codePointCount(0, value.length()) <= 500) {
            return value;
        }
        int end = value.offsetByCodePoints(0, 500);
        return value.substring(0, end);
    }

    private static String clean(String value) {
        if (value == null || value.isBlank()) {
            return null;
        }
        return value.strip();
    }

    private static boolean isHtml(String contentType) {
        if (contentType == null) {
            return false;
        }
        String mediaType = contentType.split(";", 2)[0].strip().toLowerCase(Locale.ROOT);
        return mediaType.equals("text/html") || mediaType.equals("application/xhtml+xml");
    }

    private static String getDomain(String value) {
        if (value == null) {
            return null;
        }
        try {
            String host = new URI(value).getHost();
            if (host == null) {
                return null;
            }
            if (host.startsWith("[") && host.endsWith("]")) {
                host = host.substring(1, host.length() - 1);
            }
            return host.toLowerCase(Locale.ROOT);
        } catch (URISyntaxException ignored) {
            return null;
        }
    }
}
