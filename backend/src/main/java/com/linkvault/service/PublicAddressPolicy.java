package com.linkvault.service;

import java.io.IOException;
import java.net.InetAddress;
import java.net.Inet6Address;
import java.net.URI;
import java.net.UnknownHostException;
import java.net.SocketTimeoutException;
import java.util.Arrays;
import java.util.List;
import java.util.Locale;
import java.util.concurrent.ArrayBlockingQueue;
import java.util.concurrent.ExecutionException;
import java.util.concurrent.Future;
import java.util.concurrent.RejectedExecutionException;
import java.util.concurrent.ThreadFactory;
import java.util.concurrent.ThreadPoolExecutor;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;
import java.util.concurrent.atomic.AtomicInteger;

import org.springframework.stereotype.Component;

@Component
public class PublicAddressPolicy {

    private static final int DNS_WORKER_COUNT = 4;
    private static final int DNS_QUEUE_CAPACITY = 16;
    private static final AtomicInteger DNS_THREAD_SEQUENCE = new AtomicInteger();
    private static final ThreadFactory DNS_THREAD_FACTORY = task -> {
        Thread thread = new Thread(task, "linkvault-metadata-dns-" + DNS_THREAD_SEQUENCE.incrementAndGet());
        thread.setDaemon(true);
        return thread;
    };
    private static final ThreadPoolExecutor DNS_EXECUTOR = new ThreadPoolExecutor(
            DNS_WORKER_COUNT,
            DNS_WORKER_COUNT,
            0,
            TimeUnit.MILLISECONDS,
            new ArrayBlockingQueue<>(DNS_QUEUE_CAPACITY),
            DNS_THREAD_FACTORY,
            new ThreadPoolExecutor.AbortPolicy()
    );

    private static final List<Cidr> BLOCKED_IPV4 = List.of(
            Cidr.of("0.0.0.0/8"),
            Cidr.of("10.0.0.0/8"),
            Cidr.of("100.64.0.0/10"),
            Cidr.of("127.0.0.0/8"),
            Cidr.of("169.254.0.0/16"),
            Cidr.of("172.16.0.0/12"),
            Cidr.of("192.0.0.0/24"),
            Cidr.of("192.0.2.0/24"),
            Cidr.of("192.31.196.0/24"),
            Cidr.of("192.52.193.0/24"),
            Cidr.of("192.88.99.0/24"),
            Cidr.of("192.175.48.0/24"),
            Cidr.of("192.168.0.0/16"),
            Cidr.of("198.18.0.0/15"),
            Cidr.of("198.51.100.0/24"),
            Cidr.of("203.0.113.0/24"),
            Cidr.of("224.0.0.0/4"),
            Cidr.of("240.0.0.0/4"),
            Cidr.of("168.63.129.16/32")
    );

    private static final List<Cidr> ALLOWED_IPV6_GLOBAL = List.of(Cidr.of("2000::/3"));
    private static final List<Cidr> BLOCKED_IPV6 = List.of(
            Cidr.of("2001::/23"),
            Cidr.of("2001:db8::/32"),
            Cidr.of("2001:10::/28"),
            Cidr.of("2001:20::/28"),
            Cidr.of("2002::/16"),
            Cidr.of("2620:4f:8000::/48"),
            Cidr.of("3fff::/20")
    );

    private final HostAddressResolver resolver;

    public PublicAddressPolicy(HostAddressResolver resolver) {
        this.resolver = resolver;
    }

    public InetAddress[] resolveAndValidate(URI uri, MetadataFetchDeadline deadline) throws IOException {
        if (uri == null || uri.getHost() == null || uri.getHost().isBlank()) {
            throw new IOException("Destination must have a valid host.");
        }
        String scheme = uri.getScheme();
        if (scheme == null || !(scheme.equalsIgnoreCase("http") || scheme.equalsIgnoreCase("https"))) {
            throw new IOException("Only HTTP and HTTPS destinations are allowed.");
        }
        if (uri.getRawUserInfo() != null) {
            throw new IOException("URL user-info is not allowed.");
        }

        String host = normalizeHost(uri.getHost());
        if (isInternalHostname(host)) {
            throw new IOException("Internal hostnames are not allowed.");
        }

        InetAddress[] addresses = resolveWithDeadline(host, deadline);
        if (addresses == null || addresses.length == 0) {
            throw new UnknownHostException("Destination did not resolve to an address.");
        }
        for (InetAddress address : addresses) {
            if (address == null || !isPublicAddress(address)) {
                throw new IOException("Destination resolves to a non-public address.");
            }
        }
        return addresses.clone();
    }

    private InetAddress[] resolveWithDeadline(String host, MetadataFetchDeadline deadline) throws IOException {
        Future<InetAddress[]> future;
        try {
            future = DNS_EXECUTOR.submit(() -> resolver.resolve(host));
        } catch (RejectedExecutionException exception) {
            throw new IOException("DNS resolution capacity is temporarily exhausted.", exception);
        }

        try {
            return future.get(deadline.remainingNanos(), TimeUnit.NANOSECONDS);
        } catch (TimeoutException exception) {
            future.cancel(true);
            DNS_EXECUTOR.remove((Runnable) future);
            throw new SocketTimeoutException("DNS resolution exceeded the metadata fetch deadline.");
        } catch (InterruptedException exception) {
            future.cancel(true);
            DNS_EXECUTOR.remove((Runnable) future);
            Thread.currentThread().interrupt();
            throw new IOException("DNS resolution was interrupted.", exception);
        } catch (ExecutionException exception) {
            Throwable cause = exception.getCause();
            if (cause instanceof IOException ioException) {
                throw ioException;
            }
            throw new IOException("DNS resolution failed.", cause);
        } catch (IOException exception) {
            future.cancel(true);
            DNS_EXECUTOR.remove((Runnable) future);
            throw exception;
        }
    }

    static boolean isPublicAddress(InetAddress address) {
        if (address.isAnyLocalAddress()
                || address.isLoopbackAddress()
                || address.isLinkLocalAddress()
                || address.isSiteLocalAddress()
                || address.isMulticastAddress()) {
            return false;
        }

        byte[] bytes = address.getAddress();
        if (bytes.length == 4) {
            return BLOCKED_IPV4.stream().noneMatch(cidr -> cidr.contains(bytes));
        }

        if (!(address instanceof Inet6Address) || bytes.length != 16) {
            return false;
        }

        if (isIpv4Mapped(bytes)) {
            try {
                return isPublicAddress(InetAddress.getByAddress(Arrays.copyOfRange(bytes, 12, 16)));
            } catch (UnknownHostException impossible) {
                return false;
            }
        }

        if (isIpv4Compatible(bytes)) {
            return false;
        }

        return ALLOWED_IPV6_GLOBAL.stream().anyMatch(cidr -> cidr.contains(bytes))
                && BLOCKED_IPV6.stream().noneMatch(cidr -> cidr.contains(bytes));
    }

    private static boolean isIpv4Mapped(byte[] bytes) {
        for (int i = 0; i < 10; i++) {
            if (bytes[i] != 0) {
                return false;
            }
        }
        return (bytes[10] & 0xff) == 0xff && (bytes[11] & 0xff) == 0xff;
    }

    private static boolean isIpv4Compatible(byte[] bytes) {
        for (int i = 0; i < 12; i++) {
            if (bytes[i] != 0) {
                return false;
            }
        }
        return true;
    }

    private static boolean isInternalHostname(String host) {
        if (!host.contains(".") && !host.contains(":")) {
            return true;
        }
        return host.equals("localhost")
                || host.endsWith(".localhost")
                || host.endsWith(".local")
                || host.endsWith(".internal")
                || host.endsWith(".home")
                || host.endsWith(".home.arpa")
                || host.endsWith(".lan")
                || host.endsWith(".test")
                || host.endsWith(".invalid")
                || host.endsWith(".localdomain");
    }

    private static String normalizeHost(String host) throws IOException {
        String normalized = host;
        if (normalized.startsWith("[") && normalized.endsWith("]")) {
            normalized = normalized.substring(1, normalized.length() - 1);
        }
        if (normalized.indexOf('%') >= 0) {
            throw new IOException("Scoped IPv6 addresses are not allowed.");
        }
        return normalized.toLowerCase(Locale.ROOT).replaceFirst("\\.$", "");
    }

    private record Cidr(byte[] network, int prefixLength) {

        private static Cidr of(String value) {
            String[] parts = value.split("/");
            try {
                return new Cidr(InetAddress.getByName(parts[0]).getAddress(), Integer.parseInt(parts[1]));
            } catch (UnknownHostException | NumberFormatException exception) {
                throw new ExceptionInInitializerError(exception);
            }
        }

        private boolean contains(byte[] address) {
            if (address.length != network.length) {
                return false;
            }
            int fullBytes = prefixLength / 8;
            int remainingBits = prefixLength % 8;
            for (int i = 0; i < fullBytes; i++) {
                if (address[i] != network[i]) {
                    return false;
                }
            }
            if (remainingBits == 0) {
                return true;
            }
            int mask = 0xff << (8 - remainingBits);
            return (address[fullBytes] & mask) == (network[fullBytes] & mask);
        }
    }
}
