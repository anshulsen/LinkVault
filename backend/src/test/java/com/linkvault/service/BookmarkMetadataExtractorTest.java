package com.linkvault.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.AdditionalMatchers.aryEq;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;


import java.net.InetAddress;
import java.net.URI;
import java.net.UnknownHostException;
import java.net.SocketTimeoutException;
import java.util.Arrays;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;

class BookmarkMetadataExtractorTest {

    private static final InetAddress[] PUBLIC_ADDRESS = {address(93, 184, 216, 34)};

    private MetadataHttpTransport transport;
    private HostAddressResolver resolver;
    private BookmarkMetadataExtractor extractor;

    @BeforeEach
    void setUp() {
        transport = mock(MetadataHttpTransport.class);
        resolver = host -> Arrays.copyOf(PUBLIC_ADDRESS, PUBLIC_ADDRESS.length);
        extractor = new BookmarkMetadataExtractor(
                new BookmarkUrlValidator(),
                new PublicAddressPolicy(resolver),
                transport
        );
    }

    @Test
    void extractsMetadataUsingPriorityAndResolvesImageAgainstPage() throws Exception {
        String html = """
                <html><head>
                  <meta property="og:title" content=" Spring &amp; Boot ">
                  <meta name="twitter:title" content="Twitter title">
                  <title>HTML title</title>
                  <meta property="og:description" content="Docs &amp; examples — 日本語">
                  <meta name="description" content="HTML description">
                  <meta property="og:image" content="/assets/preview.png">
                </head><body><p>Malformed but recoverable
                """;
        when(transport.get(any(URI.class), any(InetAddress[].class), any(MetadataFetchDeadline.class)))
                .thenReturn(htmlResponse(html));

        BookmarkMetadata metadata = extractor.extract("https://example.com/guide/start");

        assertThat(metadata.title()).isEqualTo("Spring & Boot");
        assertThat(metadata.description()).isEqualTo("Docs & examples — 日本語");
        assertThat(metadata.domain()).isEqualTo("example.com");
        assertThat(metadata.imageUrl()).isEqualTo("https://example.com/assets/preview.png");
        verify(transport).get(
                        eq(URI.create("https://example.com/guide/start")),
                        aryEq(PUBLIC_ADDRESS),
                        any(MetadataFetchDeadline.class)
                );
    }

    @Test
    void fallsBackFromEmptyOpenGraphTitleToTwitterThenHtmlTitle() throws Exception {
        when(transport.get(any(URI.class), any(InetAddress[].class), any(MetadataFetchDeadline.class)))
                .thenReturn(htmlResponse("""
                <meta property="og:title" content="  ">
                <meta name="twitter:title" content="Twitter title">
                <title>HTML title</title>
                <meta property="og:description" content="">
                <meta name="description" content="HTML description">
                """));

        BookmarkMetadata metadata = extractor.extract("https://example.com/page");

        assertThat(metadata.title()).isEqualTo("Twitter title");
        assertThat(metadata.description()).isEqualTo("HTML description");
    }

    @Test
    void fallsBackToHtmlTitleWhenSocialTitlesAreMissing() throws Exception {
        when(transport.get(any(URI.class), any(InetAddress[].class), any(MetadataFetchDeadline.class)))
                .thenReturn(htmlResponse("<title>Fallback &amp; decoded</title>"));

        assertThat(extractor.extract("https://example.com/page").title())
                .isEqualTo("Fallback & decoded");
    }

    @Test
    void ignoresInvalidImageUrlWithoutDiscardingOtherMetadata() throws Exception {
        when(transport.get(any(URI.class), any(InetAddress[].class), any(MetadataFetchDeadline.class)))
                .thenReturn(htmlResponse("""
                <meta property="og:title" content="Page title">
                <meta property="og:image" content="javascript:alert(1)">
                """));

        BookmarkMetadata metadata = extractor.extract("https://example.com/page");

        assertThat(metadata.title()).isEqualTo("Page title");
        assertThat(metadata.imageUrl()).isNull();
    }

    @Test
    void skipsNonHtmlResponses() throws Exception {
        when(transport.get(any(URI.class), any(InetAddress[].class), any(MetadataFetchDeadline.class)))
                .thenReturn(new MetadataHttpResponse(200, "application/pdf", null, "not html".getBytes()));

        BookmarkMetadata metadata = extractor.extract("https://example.com/file");

        assertThat(metadata.title()).isNull();
        assertThat(metadata.description()).isNull();
        assertThat(metadata.imageUrl()).isNull();
        assertThat(metadata.domain()).isEqualTo("example.com");
    }

    @Test
    void rejectsRedirectToPrivateAddressBeforeTransportIsCalledForIt() throws Exception {
        HostAddressResolver restrictedResolver = host -> host.equals("example.com")
                ? PUBLIC_ADDRESS.clone()
                : new InetAddress[]{InetAddress.getByAddress(new byte[]{10, 0, 0, 4})};
        extractor = new BookmarkMetadataExtractor(
                new BookmarkUrlValidator(),
                new PublicAddressPolicy(restrictedResolver),
                transport
        );
        when(transport.get(
                eq(URI.create("https://example.com/start")),
                any(InetAddress[].class),
                any(MetadataFetchDeadline.class)
        )).thenReturn(new MetadataHttpResponse(
                        302,
                        null,
                        "https://private.example/secret",
                        new byte[0]
                ));

        BookmarkMetadata metadata = extractor.extract("https://example.com/start");

        assertThat(metadata.title()).isNull();
        verify(transport, org.mockito.Mockito.times(1)).get(
                        any(URI.class),
                        any(InetAddress[].class),
                        any(MetadataFetchDeadline.class)
                );
    }

    @Test
    void validatesAndFetchesEveryRedirectDestination() throws Exception {
        when(transport.get(
                eq(URI.create("https://example.com/start")),
                any(InetAddress[].class),
                any(MetadataFetchDeadline.class)
        )).thenReturn(new MetadataHttpResponse(302, null, "/final", new byte[0]));
        when(transport.get(
                eq(URI.create("https://example.com/final")),
                any(InetAddress[].class),
                any(MetadataFetchDeadline.class)
        )).thenReturn(htmlResponse("<title>Redirected</title>"));

        BookmarkMetadata metadata = extractor.extract("https://example.com/start");

        assertThat(metadata.title()).isEqualTo("Redirected");
        verify(transport).get(
                eq(URI.create("https://example.com/start")),
                any(InetAddress[].class),
                any(MetadataFetchDeadline.class)
        );
        verify(transport).get(
                eq(URI.create("https://example.com/final")),
                any(InetAddress[].class),
                any(MetadataFetchDeadline.class)
        );
    }

    @Test
    void stopsAfterMaximumRedirects() throws Exception {
        when(transport.get(any(URI.class), any(InetAddress[].class), any(MetadataFetchDeadline.class)))
                .thenReturn(new MetadataHttpResponse(302, null, "/again", new byte[0]));

        BookmarkMetadata metadata = extractor.extract("https://example.com/start");

        assertThat(metadata.title()).isNull();
        verify(transport, org.mockito.Mockito.times(6)).get(
                        any(URI.class),
                        any(InetAddress[].class),
                        any(MetadataFetchDeadline.class)
                );
    }

    @Test
    void ignoresOversizedMockedResponseAndTimedOutFetch() throws Exception {
        byte[] oversized = new byte[SafeMetadataHttpTransport.MAX_RESPONSE_BYTES + 1];
        when(transport.get(
                eq(URI.create("https://example.com/large")),
                any(InetAddress[].class),
                any(MetadataFetchDeadline.class)
        )).thenReturn(new MetadataHttpResponse(200, "text/html", null, oversized));

        assertThat(extractor.extract("https://example.com/large").title()).isNull();

        when(transport.get(any(URI.class), any(InetAddress[].class), any(MetadataFetchDeadline.class)))
                .thenThrow(new SocketTimeoutException("timed out"));
        BookmarkMetadata timedOut = extractor.extract("https://example.com/slow");
        assertThat(timedOut.title()).isNull();
        assertThat(timedOut.domain()).isEqualTo("example.com");
    }

    @Test
    void configuredConnectAndReadTimeoutsMatchApprovedLimits() {
        assertThat(SafeMetadataHttpTransport.CONNECT_TIMEOUT_MILLIS).isEqualTo(3_000);
        assertThat(SafeMetadataHttpTransport.READ_TIMEOUT_MILLIS).isEqualTo(5_000);
    }

    @Test
    void unsafeInitialDestinationIsNotRequested() throws Exception {
        HostAddressResolver privateResolver = host -> new InetAddress[]{
                InetAddress.getByAddress(new byte[]{(byte) 192, (byte) 168, 1, 10})
        };
        extractor = new BookmarkMetadataExtractor(
                new BookmarkUrlValidator(),
                new PublicAddressPolicy(privateResolver),
                transport
        );

        BookmarkMetadata metadata = extractor.extract("https://example.com/private");

        assertThat(metadata.domain()).isEqualTo("example.com");
        assertThat(metadata.title()).isNull();
        verify(transport, never()).get(
                any(URI.class),
                any(InetAddress[].class),
                any(MetadataFetchDeadline.class)
        );
    }

    private MetadataHttpResponse htmlResponse(String body) {
        return new MetadataHttpResponse(200, "text/html; charset=UTF-8", null, body.getBytes(java.nio.charset.StandardCharsets.UTF_8));
    }

    private static InetAddress address(int first, int second, int third, int fourth) {
        try {
            return InetAddress.getByAddress(new byte[]{(byte) first, (byte) second, (byte) third, (byte) fourth});
        } catch (UnknownHostException impossible) {
            throw new AssertionError(impossible);
        }
    }
}
