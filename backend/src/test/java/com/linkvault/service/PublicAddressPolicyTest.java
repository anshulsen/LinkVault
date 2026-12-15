package com.linkvault.service;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import java.net.InetAddress;
import java.net.SocketTimeoutException;
import java.net.URI;
import java.time.Duration;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.TimeUnit;

import org.junit.jupiter.api.Test;

class PublicAddressPolicyTest {

    @Test
    void boundsDnsResolutionByTheRemainingFetchDeadline() throws InterruptedException {
        CountDownLatch resolverStarted = new CountDownLatch(1);
        CountDownLatch releaseResolver = new CountDownLatch(1);
        HostAddressResolver blockingResolver = host -> {
            resolverStarted.countDown();
            try {
                releaseResolver.await();
            } catch (InterruptedException exception) {
                Thread.currentThread().interrupt();
            }
            return new InetAddress[]{InetAddress.getByAddress(new byte[]{(byte) 93, (byte) 184, (byte) 216, 34})};
        };
        PublicAddressPolicy policy = new PublicAddressPolicy(blockingResolver);

        try {
            assertThatThrownBy(() -> policy.resolveAndValidate(
                    URI.create("https://example.com/page"),
                    MetadataFetchDeadline.after(Duration.ofMillis(100))
            )).isInstanceOf(SocketTimeoutException.class);
            assertThat(resolverStarted.await(1, TimeUnit.SECONDS)).isTrue();
        } finally {
            releaseResolver.countDown();
        }
    }

    @Test
    void rejectsWhenTheFetchDeadlineIsAlreadyExpired() {
        PublicAddressPolicy policy = new PublicAddressPolicy(host -> {
            throw new AssertionError("DNS must not start after the deadline expires");
        });

        assertThatThrownBy(() -> policy.resolveAndValidate(
                URI.create("https://example.com/page"),
                MetadataFetchDeadline.after(Duration.ofNanos(1))
        )).isInstanceOf(SocketTimeoutException.class);
    }
}
