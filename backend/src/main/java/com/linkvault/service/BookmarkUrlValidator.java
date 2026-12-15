package com.linkvault.service;

import java.net.URI;
import java.net.URISyntaxException;
import java.util.Locale;

import org.springframework.stereotype.Component;

import com.linkvault.exception.BadRequestException;

@Component
public class BookmarkUrlValidator {

    public void validate(String value) {
        if (value == null || value.isBlank()) {
            throw new BadRequestException("url must not be blank.");
        }

        URI uri;
        try {
            uri = new URI(value);
        } catch (URISyntaxException exception) {
            throw new BadRequestException("url must be a valid absolute HTTP or HTTPS URL.");
        }

        String scheme = uri.getScheme();
        if (!uri.isAbsolute()
                || scheme == null
                || !(scheme.toLowerCase(Locale.ROOT).equals("http")
                || scheme.toLowerCase(Locale.ROOT).equals("https"))
                || uri.getHost() == null
                || uri.getHost().isBlank()
                || uri.getRawUserInfo() != null
                || uri.getPort() > 65535
                || (uri.getRawAuthority() != null && uri.getRawAuthority().endsWith(":"))) {
            throw new BadRequestException(
                    "url must be a valid absolute HTTP or HTTPS URL with a host and no embedded credentials."
            );
        }
    }
}
