package com.linkvault.url;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

import org.junit.jupiter.api.Test;

class BookmarkUrlIdentityTest {

    @Test
    void foldsHostAndSchemeCaseRemovesDefaultPortAndEquatesRootPathForms() {
        BookmarkUrlIdentity first = BookmarkUrlIdentity.from("HTTP://Example.COM:80");
        BookmarkUrlIdentity second = BookmarkUrlIdentity.from("http://example.com/");

        assertThat(first.canonicalUrl()).isEqualTo("http://example.com/");
        assertThat(first).isEqualTo(second);
    }

    @Test
    void preservesMeaningfulPathsTrailingSlashesQueriesAndFragments() {
        BookmarkUrlIdentity base = BookmarkUrlIdentity.from("https://example.com/a?x=1&x=2#section");

        assertThat(base.canonicalUrl()).isEqualTo("https://example.com/a?x=1&x=2#section");
        assertThat(base.fingerprint()).isNotEqualTo(
                BookmarkUrlIdentity.from("https://example.com/a/?x=1&x=2#section").fingerprint()
        );
        assertThat(base.fingerprint()).isNotEqualTo(
                BookmarkUrlIdentity.from("https://example.com/a?x=2&x=1#section").fingerprint()
        );
        assertThat(base.fingerprint()).isNotEqualTo(
                BookmarkUrlIdentity.from("https://example.com/a?x=1&x=2").fingerprint()
        );
        assertThat(base.fingerprint()).isNotEqualTo(
                BookmarkUrlIdentity.from("http://example.com/a?x=1&x=2#section").fingerprint()
        );
    }

    @Test
    void rejectsUnsupportedAndMalformedUrls() {
        assertThatThrownBy(() -> BookmarkUrlIdentity.from("ftp://example.com/file"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> BookmarkUrlIdentity.from("https://user@example.com/"))
                .isInstanceOf(IllegalArgumentException.class);
        assertThatThrownBy(() -> BookmarkUrlIdentity.from("https://bad host/"))
                .isInstanceOf(IllegalArgumentException.class);
    }
}
