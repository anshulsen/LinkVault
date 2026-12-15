package com.linkvault.service;

import java.io.IOException;
import java.net.SocketTimeoutException;
import java.time.Duration;
import java.util.concurrent.TimeUnit;

final class MetadataFetchDeadline {

    static final Duration DEFAULT_DURATION = Duration.ofSeconds(15);

    private final long deadlineNanos;

    private MetadataFetchDeadline(Duration duration) {
        this.deadlineNanos = System.nanoTime() + duration.toNanos();
    }

    static MetadataFetchDeadline start() {
        return after(DEFAULT_DURATION);
    }

    static MetadataFetchDeadline after(Duration duration) {
        if (duration.isNegative() || duration.isZero()) {
            throw new IllegalArgumentException("Metadata deadline must be positive.");
        }
        return new MetadataFetchDeadline(duration);
    }

    long remainingNanos() throws IOException {
        long remaining = deadlineNanos - System.nanoTime();
        if (remaining <= 0) {
            throw new SocketTimeoutException("Metadata fetch deadline exceeded.");
        }
        return remaining;
    }

    long remainingMillis() throws IOException {
        return Math.max(1, TimeUnit.NANOSECONDS.toMillis(remainingNanos()));
    }

    long remainingMillisCappedAt(long capMillis) throws IOException {
        return Math.min(capMillis, remainingMillis());
    }

    void check() throws IOException {
        remainingNanos();
    }
}
