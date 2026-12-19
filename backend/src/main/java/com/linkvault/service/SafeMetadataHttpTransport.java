package com.linkvault.service;

import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.io.InputStream;
import java.net.InetAddress;
import java.net.SocketException;
import java.net.URI;
import java.net.UnknownHostException;
import java.util.Arrays;
import java.util.Locale;
import java.util.concurrent.Executors;
import java.util.concurrent.ScheduledExecutorService;
import java.util.concurrent.ThreadFactory;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.atomic.AtomicInteger;

import org.apache.hc.client5.http.DnsResolver;
import org.apache.hc.client5.http.config.RequestConfig;
import org.apache.hc.client5.http.impl.classic.CloseableHttpClient;
import org.apache.hc.client5.http.impl.classic.CloseableHttpResponse;
import org.apache.hc.client5.http.impl.classic.HttpClients;
import org.apache.hc.client5.http.impl.io.PoolingHttpClientConnectionManager;
import org.apache.hc.client5.http.impl.io.PoolingHttpClientConnectionManagerBuilder;
import org.apache.hc.core5.http.HttpEntity;

import org.apache.hc.core5.util.Timeout;
import org.apache.hc.client5.http.config.ConnectionConfig;
import org.apache.hc.client5.http.classic.methods.HttpGet;
import org.springframework.stereotype.Component;

@Component
public class SafeMetadataHttpTransport implements MetadataHttpTransport {

    private static final AtomicInteger DEADLINE_THREAD_SEQUENCE = new AtomicInteger();
    private static final ThreadFactory DEADLINE_THREAD_FACTORY = task -> {
        Thread thread = new Thread(task, "linkvault-metadata-deadline-" + DEADLINE_THREAD_SEQUENCE.incrementAndGet());
        thread.setDaemon(true);
        return thread;
    };
    private static final ScheduledExecutorService DEADLINE_EXECUTOR =
            Executors.newSingleThreadScheduledExecutor(DEADLINE_THREAD_FACTORY);

    public static final int CONNECT_TIMEOUT_MILLIS = 3_000;
    public static final int READ_TIMEOUT_MILLIS = 5_000;
    public static final int MAX_RESPONSE_BYTES = 2 * 1024 * 1024;

    @Override
    public MetadataHttpResponse get(
            URI uri,
            InetAddress[] pinnedAddresses,
            MetadataFetchDeadline deadline
    ) throws IOException {
        if (pinnedAddresses == null || pinnedAddresses.length == 0) {
            throw new UnknownHostException("No validated destination addresses were supplied.");
        }

        DnsResolver pinnedResolver = createPinnedResolver(uri, pinnedAddresses);

        long remainingMillis = deadline.remainingMillis();
        ConnectionConfig connectionConfig = connectionConfig(remainingMillis);
        PoolingHttpClientConnectionManager connectionManager = PoolingHttpClientConnectionManagerBuilder.create()
                .setDnsResolver(pinnedResolver)
                .setDefaultConnectionConfig(connectionConfig)
                .build();
        RequestConfig requestConfig = requestConfig(remainingMillis);

        HttpGet request = new HttpGet(uri);
        request.setConfig(requestConfig);
        request.setHeader("Accept", "text/html,application/xhtml+xml;q=0.9,*/*;q=0.1");
        request.setHeader("Accept-Encoding", "identity");
        request.setHeader("User-Agent", "LinkVault-Metadata/1.0");
        request.setHeader("Connection", "close");

        var deadlineAbort = DEADLINE_EXECUTOR.schedule(
                request::cancel,
                deadline.remainingNanos(),
                TimeUnit.NANOSECONDS
        );

        try (CloseableHttpClient client = HttpClients.custom()
                .setConnectionManager(connectionManager)
                .disableRedirectHandling()
                .disableContentCompression()
                .build()) {
            CloseableHttpResponse response = client.execute(request);
            boolean responseAbandoned = false;
            try {
                int status = response.getCode();
                String contentType = response.getFirstHeader("Content-Type") == null
                        ? null
                        : response.getFirstHeader("Content-Type").getValue();
                String location = response.getFirstHeader("Location") == null
                        ? null
                        : response.getFirstHeader("Location").getValue();

                if (isRedirect(status) || status < 200 || status >= 300 || !isHtml(contentType)) {
                    responseAbandoned = true;
                    request.cancel();
                    return new MetadataHttpResponse(status, contentType, location, new byte[0]);
                }

                HttpEntity entity = response.getEntity();
                if (entity == null) {
                    return new MetadataHttpResponse(status, contentType, location, new byte[0]);
                }
                if (entity.getContentLength() > MAX_RESPONSE_BYTES) {
                    responseAbandoned = true;
                    request.cancel();
                    throw new IOException("Metadata response exceeds the configured size limit.");
                }
                try {
                    return new MetadataHttpResponse(status, contentType, location, readBounded(entity.getContent()));
                } catch (IOException exception) {
                    responseAbandoned = true;
                    request.cancel();
                    throw exception;
                }
            } finally {
                try {
                    response.close();
                } catch (SocketException exception) {
                    if (!responseAbandoned) {
                        throw exception;
                    }
                }
            }
        } finally {
            deadlineAbort.cancel(false);
        }
    }

    static DnsResolver createPinnedResolver(URI uri, InetAddress[] pinnedAddresses) throws UnknownHostException {
        if (pinnedAddresses == null || pinnedAddresses.length == 0) {
            throw new UnknownHostException("No validated destination addresses were supplied.");
        }
        String expectedHost = normalizeHost(uri.getHost());
        return new DnsResolver() {
            @Override
            public InetAddress[] resolve(String host) throws UnknownHostException {
                requireExpectedHost(host, expectedHost);
                return Arrays.copyOf(pinnedAddresses, pinnedAddresses.length);
            }

            @Override
            public String resolveCanonicalHostname(String host) throws UnknownHostException {
                requireExpectedHost(host, expectedHost);
                return expectedHost;
            }
        };
    }

    private static void requireExpectedHost(String host, String expectedHost) throws UnknownHostException {
        if (!normalizeHost(host).equals(expectedHost)) {
            throw new UnknownHostException("Unvalidated host resolution was requested.");
        }
    }

    static ConnectionConfig connectionConfig() {
        return connectionConfig(READ_TIMEOUT_MILLIS);
    }

    static ConnectionConfig connectionConfig(long remainingMillis) {
        return ConnectionConfig.custom()
                .setConnectTimeout(Timeout.ofMilliseconds(Math.min(CONNECT_TIMEOUT_MILLIS, remainingMillis)))
                .setSocketTimeout(Timeout.ofMilliseconds(Math.min(READ_TIMEOUT_MILLIS, remainingMillis)))
                .build();
    }

    static RequestConfig requestConfig() {
        return requestConfig(READ_TIMEOUT_MILLIS);
    }

    static RequestConfig requestConfig(long remainingMillis) {
        return RequestConfig.custom()
                .setConnectionRequestTimeout(Timeout.ofMilliseconds(Math.min(CONNECT_TIMEOUT_MILLIS, remainingMillis)))
                .setResponseTimeout(Timeout.ofMilliseconds(Math.min(READ_TIMEOUT_MILLIS, remainingMillis)))
                .build();
    }

    static byte[] readBounded(InputStream inputStream) throws IOException {
        try (InputStream input = inputStream; ByteArrayOutputStream output = new ByteArrayOutputStream()) {
            byte[] buffer = new byte[8_192];
            int total = 0;
            int read;
            while ((read = input.read(buffer)) != -1) {
                total += read;
                if (total > MAX_RESPONSE_BYTES) {
                    throw new IOException("Metadata response exceeds the configured size limit.");
                }
                output.write(buffer, 0, read);
            }
            return output.toByteArray();
        }
    }

    private static boolean isRedirect(int status) {
        return status == 301 || status == 302 || status == 303 || status == 307 || status == 308;
    }

    private static boolean isHtml(String contentType) {
        if (contentType == null) {
            return false;
        }
        String mediaType = contentType.split(";", 2)[0].strip().toLowerCase(Locale.ROOT);
        return mediaType.equals("text/html") || mediaType.equals("application/xhtml+xml");
    }

    private static String normalizeHost(String host) {
        if (host == null) {
            return "";
        }
        String normalized = host;
        if (normalized.startsWith("[") && normalized.endsWith("]")) {
            normalized = normalized.substring(1, normalized.length() - 1);
        }
        return normalized.toLowerCase(Locale.ROOT).replaceFirst("\\.$", "");
    }
}
