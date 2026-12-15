package com.linkvault.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.io.ByteArrayInputStream;
import java.io.IOException;
import java.io.OutputStream;
import java.net.InetAddress;
import java.net.InetSocketAddress;
import java.net.URI;
import java.net.UnknownHostException;
import java.time.Duration;
import java.util.concurrent.Executors;
import java.util.concurrent.TimeUnit;

import com.sun.net.httpserver.HttpServer;
import org.apache.hc.client5.http.DnsResolver;
import org.junit.jupiter.api.Test;

class SafeMetadataHttpTransportTest {

    @Test
    void configuresApprovedConnectionAndReadTimeouts() {
        assertThat(SafeMetadataHttpTransport.connectionConfig().getConnectTimeout().toMilliseconds())
                .isEqualTo(3_000);
        assertThat(SafeMetadataHttpTransport.connectionConfig().getSocketTimeout().toMilliseconds())
                .isEqualTo(5_000);
        assertThat(SafeMetadataHttpTransport.requestConfig().getConnectionRequestTimeout().toMilliseconds())
                .isEqualTo(3_000);
        assertThat(SafeMetadataHttpTransport.requestConfig().getResponseTimeout().toMilliseconds())
                .isEqualTo(5_000);
    }

    @Test
    void resolverUsesOnlyTheAddressesValidatedForTheCurrentHost() throws Exception {
        InetAddress pinnedAddress = InetAddress.getByAddress(new byte[]{93, (byte) 184, (byte) 216, 34});
        DnsResolver resolver = SafeMetadataHttpTransport.createPinnedResolver(
                URI.create("https://example.com/page"),
                new InetAddress[]{pinnedAddress}
        );

        assertThat(resolver.resolve("example.com")).containsExactly(pinnedAddress);
        assertThat(resolver.resolveCanonicalHostname("example.com")).isEqualTo("example.com");
        assertThatThrownBy(() -> resolver.resolve("other.example"))
                .isInstanceOf(UnknownHostException.class);
        assertThatThrownBy(() -> resolver.resolveCanonicalHostname("other.example"))
                .isInstanceOf(UnknownHostException.class);
    }

    @Test
    void overallDeadlineCapsIndividualHttpTimeouts() {
        assertThat(SafeMetadataHttpTransport.requestConfig(1_000).getResponseTimeout().toMilliseconds())
                .isEqualTo(1_000);
        assertThat(SafeMetadataHttpTransport.connectionConfig(1_000).getSocketTimeout().toMilliseconds())
                .isEqualTo(1_000);
    }

    @Test
    void unusedRedirectBodyIsAbandonedInsteadOfDrained() throws Exception {
        HttpServer server = HttpServer.create(new InetSocketAddress(InetAddress.getLoopbackAddress(), 0), 0);
        server.setExecutor(Executors.newCachedThreadPool(task -> {
            Thread thread = new Thread(task, "metadata-transport-test-server");
            thread.setDaemon(true);
            return thread;
        }));
        server.createContext("/redirect", exchange -> {
            exchange.getResponseHeaders().add("Location", "/destination");
            exchange.getResponseHeaders().add("Content-Type", "text/html");
            exchange.sendResponseHeaders(302, 32L * 1024 * 1024);
            try (OutputStream body = exchange.getResponseBody()) {
                body.write(new byte[8_192]);
                body.flush();
                TimeUnit.SECONDS.sleep(2);
            } catch (IOException ignored) {
                // The client should close the connection without consuming the unused body.
            } catch (InterruptedException exception) {
                Thread.currentThread().interrupt();
            }
        });
        server.start();

        try {
            int port = server.getAddress().getPort();
            URI uri = URI.create("http://metadata.test:" + port + "/redirect");
            InetAddress[] pinned = {InetAddress.getLoopbackAddress()};
            long started = System.nanoTime();

            MetadataHttpResponse response = new SafeMetadataHttpTransport().get(
                    uri,
                    pinned,
                    MetadataFetchDeadline.after(Duration.ofSeconds(5))
            );

            assertThat(response.statusCode()).isEqualTo(302);
            assertThat(response.body()).isEmpty();
            assertThat(TimeUnit.NANOSECONDS.toMillis(System.nanoTime() - started)).isLessThan(1_500);
        } finally {
            server.stop(0);
        }
    }

    @Test
    void readsAtMostTwoMebibytes() throws Exception {
        byte[] body = new byte[SafeMetadataHttpTransport.MAX_RESPONSE_BYTES];

        assertThat(SafeMetadataHttpTransport.readBounded(new ByteArrayInputStream(body)))
                .hasSize(SafeMetadataHttpTransport.MAX_RESPONSE_BYTES);
    }

    @Test
    void rejectsBodyLargerThanTwoMebibytes() {
        byte[] body = new byte[SafeMetadataHttpTransport.MAX_RESPONSE_BYTES + 1];

        assertThatThrownBy(() -> SafeMetadataHttpTransport.readBounded(new ByteArrayInputStream(body)))
                .isInstanceOf(IOException.class)
                .hasMessageContaining("size limit");
    }
}
