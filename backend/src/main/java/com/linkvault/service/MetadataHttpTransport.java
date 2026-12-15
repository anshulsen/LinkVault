package com.linkvault.service;

import java.io.IOException;
import java.net.InetAddress;
import java.net.URI;

public interface MetadataHttpTransport {

    MetadataHttpResponse get(
            URI uri,
            InetAddress[] pinnedAddresses,
            MetadataFetchDeadline deadline
    ) throws IOException;
}
