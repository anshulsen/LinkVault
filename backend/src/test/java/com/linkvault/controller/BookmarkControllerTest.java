package com.linkvault.controller;

import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.patch;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;
import org.springframework.validation.beanvalidation.LocalValidatorFactoryBean;

import com.linkvault.dto.BookmarkPageResponse;
import com.linkvault.dto.BookmarkResponse;
import com.linkvault.exception.ApiExceptionHandler;
import com.linkvault.exception.BadRequestException;
import com.linkvault.exception.DuplicateBookmarkException;
import com.linkvault.exception.ResourceNotFoundException;
import com.linkvault.service.BookmarkSearchCriteria;
import com.linkvault.service.BookmarkService;

class BookmarkControllerTest {

    private static final String OWNER_ID = "test-owner";

    private BookmarkService bookmarkService;
    private MockMvc mockMvc;
    private LocalValidatorFactoryBean validator;

    @BeforeEach
    void setUp() {
        bookmarkService = org.mockito.Mockito.mock(BookmarkService.class);
        validator = new LocalValidatorFactoryBean();
        validator.afterPropertiesSet();
        mockMvc = MockMvcBuilders.standaloneSetup(new BookmarkController(bookmarkService))
                .defaultRequest(get("/").principal(() -> OWNER_ID))
                .setControllerAdvice(new ApiExceptionHandler())
                .setValidator(validator)
                .build();
    }

    @Test
    void listUsesDefaultPagination() throws Exception {
        when(bookmarkService.list(0, 20, BookmarkSearchCriteria.none(), OWNER_ID))
                .thenReturn(new BookmarkPageResponse(List.of(), 0, 20, 0, 0));

        mockMvc.perform(get("/api/bookmarks"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(20))
                .andExpect(jsonPath("$.items").isArray());

        verify(bookmarkService).list(0, 20, BookmarkSearchCriteria.none(), OWNER_ID);
    }

    @Test
    void listReturnsBadRequestForExcessivePageSize() throws Exception {
        when(bookmarkService.list(0, 101, BookmarkSearchCriteria.none(), OWNER_ID))
                .thenThrow(new BadRequestException("size must be between 1 and 100."));

        mockMvc.perform(get("/api/bookmarks").queryParam("size", "101"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("size must be between 1 and 100."));
    }

    @Test
    void listReturnsBadRequestForMalformedPageNumber() throws Exception {
        mockMvc.perform(get("/api/bookmarks").queryParam("page", "not-a-number"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.detail").value("Request parameters or body are invalid."));

        verifyNoInteractions(bookmarkService);
    }

    @Test
    void listPassesCombinedFiltersAndRepeatedTagsToService() throws Exception {
        UUID collectionId = UUID.randomUUID();
        UUID firstTagId = UUID.randomUUID();
        UUID secondTagId = UUID.randomUUID();
        BookmarkSearchCriteria criteria = BookmarkSearchCriteria.from(
                " spring ",
                collectionId.toString(),
                true,
                List.of(firstTagId, secondTagId)
        );
        when(bookmarkService.list(2, 10, criteria, OWNER_ID))
                .thenReturn(new BookmarkPageResponse(List.of(), 2, 10, 0, 0));

        mockMvc.perform(get("/api/bookmarks")
                        .queryParam("q", " spring ")
                        .queryParam("collectionId", collectionId.toString())
                        .queryParam("favorite", "true")
                        .queryParam("tagIds", firstTagId.toString(), secondTagId.toString())
                        .queryParam("page", "2")
                        .queryParam("size", "10"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(2));

        verify(bookmarkService).list(2, 10, criteria, OWNER_ID);
    }

    @Test
    void listAcceptsInboxSentinelAndRejectsMalformedFilterValues() throws Exception {
        when(bookmarkService.list(0, 20, BookmarkSearchCriteria.from("", "inbox", null, null), OWNER_ID))
                .thenReturn(new BookmarkPageResponse(List.of(), 0, 20, 0, 0));

        mockMvc.perform(get("/api/bookmarks").queryParam("collectionId", "inbox"))
                .andExpect(status().isOk());

        mockMvc.perform(get("/api/bookmarks").queryParam("collectionId", "not-a-uuid"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));

        mockMvc.perform(get("/api/bookmarks").queryParam("tagIds", "not-a-uuid"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void createReturnsLocationAndResponseDto() throws Exception {
        UUID id = UUID.randomUUID();
        when(bookmarkService.create(org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.eq(OWNER_ID)))
                .thenReturn(response(id));

        mockMvc.perform(post("/api/bookmarks")
                        .contentType("application/json")
                        .content("""
                                {
                                  "url": "https://example.com/article",
                                  "isFavorite": false,
                                  "tagIds": []
                                }
                                """))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "/api/bookmarks/" + id))
                .andExpect(jsonPath("$.id").value(id.toString()))
                .andExpect(jsonPath("$.url").value("https://example.com/article"))
                .andExpect(jsonPath("$.tags").isArray());
    }

    @Test
    void duplicateCreateReturnsStructuredConflictWithExistingBookmark() throws Exception {
        UUID existingId = UUID.randomUUID();
        UUID collectionId = UUID.randomUUID();
        BookmarkResponse existing = new BookmarkResponse(
                existingId,
                "https://example.com/article",
                "Article",
                null,
                "example.com",
                null,
                false,
                collectionId,
                List.of(),
                Instant.parse("2026-01-01T00:00:00Z"),
                Instant.parse("2026-01-01T00:00:00Z")
        );
        when(bookmarkService.create(org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.eq(OWNER_ID)))
                .thenThrow(new DuplicateBookmarkException(existing));

        mockMvc.perform(post("/api/bookmarks")
                        .contentType("application/json")
                        .content("{\"url\":\"https://example.com/article\"}"))
                .andExpect(status().isConflict())
                .andExpect(jsonPath("$.status").value(409))
                .andExpect(jsonPath("$.code").value("duplicate_bookmark"))
                .andExpect(jsonPath("$.existingBookmark.id").value(existingId.toString()))
                .andExpect(jsonPath("$.existingBookmark.url").value("https://example.com/article"))
                .andExpect(jsonPath("$.existingBookmark.collectionId").value(collectionId.toString()));
    }

    @Test
    void createRejectsBlankUrl() throws Exception {
        mockMvc.perform(post("/api/bookmarks")
                        .contentType("application/json")
                        .content("{\"url\":\" \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.url").exists());

        verifyNoInteractions(bookmarkService);
    }

    @Test
    void putRequiresExplicitIsFavorite() throws Exception {
        mockMvc.perform(put("/api/bookmarks/{id}", UUID.randomUUID())
                        .contentType("application/json")
                        .content("{\"url\":\"https://example.com\"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.isFavorite").exists());

        verifyNoInteractions(bookmarkService);
    }

    @Test
    void missingBookmarkReturnsNotFoundProblemDetail() throws Exception {
        UUID id = UUID.randomUUID();
        when(bookmarkService.getById(id, OWNER_ID))
                .thenThrow(new ResourceNotFoundException("Bookmark not found: " + id));

        mockMvc.perform(get("/api/bookmarks/{id}", id))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.detail").value("Bookmark not found: " + id));
    }

    @Test
    void putReturnsUpdatedBookmark() throws Exception {
        UUID id = UUID.randomUUID();
        when(bookmarkService.update(org.mockito.ArgumentMatchers.eq(id),
                org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.eq(OWNER_ID))).thenReturn(response(id, true));

        mockMvc.perform(put("/api/bookmarks/{id}", id)
                        .contentType("application/json")
                        .content("""
                                {
                                  "url": "https://example.com/updated",
                                  "isFavorite": true
                                }
                                """))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id.toString()))
                .andExpect(jsonPath("$.isFavorite").value(true));

        org.mockito.ArgumentCaptor<com.linkvault.dto.UpdateBookmarkRequest> request =
                org.mockito.ArgumentCaptor.forClass(com.linkvault.dto.UpdateBookmarkRequest.class);
        verify(bookmarkService).update(org.mockito.ArgumentMatchers.eq(id), request.capture(), org.mockito.ArgumentMatchers.eq(OWNER_ID));
        org.assertj.core.api.Assertions.assertThat(request.getValue().getIsFavorite()).isTrue();
        org.assertj.core.api.Assertions.assertThat(request.getValue().getTitle()).isNull();
        org.assertj.core.api.Assertions.assertThat(request.getValue().getCollectionId()).isNull();
        org.assertj.core.api.Assertions.assertThat(request.getValue().getTagIds()).isNull();
    }

    @Test
    void deleteReturnsNoContent() throws Exception {
        UUID id = UUID.randomUUID();

        mockMvc.perform(delete("/api/bookmarks/{id}", id))
                .andExpect(status().isNoContent());

        verify(bookmarkService).delete(id, OWNER_ID);
    }

    @Test
    void malformedBookmarkUuidReturnsBadRequest() throws Exception {
        mockMvc.perform(get("/api/bookmarks/not-a-uuid"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400));
    }

    @Test
    void unsupportedMethodPreservesMethodNotAllowedStatus() throws Exception {
        mockMvc.perform(patch("/api/bookmarks"))
                .andExpect(status().isMethodNotAllowed())
                .andExpect(header().exists("Allow"));
    }

    @Test
    void unsupportedMediaTypePreservesUnsupportedMediaTypeStatus() throws Exception {
        mockMvc.perform(post("/api/bookmarks")
                        .contentType("text/plain")
                        .content("not json"))
                .andExpect(status().isUnsupportedMediaType());
    }

    @Test
    void missingCollectionReferenceReturnsNotFound() throws Exception {
        UUID collectionId = UUID.randomUUID();
        when(bookmarkService.create(org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.eq(OWNER_ID)))
                .thenThrow(new ResourceNotFoundException("Collection not found: " + collectionId));

        mockMvc.perform(post("/api/bookmarks")
                        .contentType("application/json")
                        .content("""
                                {
                                  "url": "https://example.com",
                                  "collectionId": "%s"
                                }
                                """.formatted(collectionId)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void missingTagReferenceReturnsNotFound() throws Exception {
        UUID tagId = UUID.randomUUID();
        when(bookmarkService.create(org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.eq(OWNER_ID)))
                .thenThrow(new ResourceNotFoundException("Tag not found: " + tagId));

        mockMvc.perform(post("/api/bookmarks")
                        .contentType("application/json")
                        .content("""
                                {
                                  "url": "https://example.com",
                                  "tagIds": ["%s"]
                                }
                                """.formatted(tagId)))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404));
    }

    @Test
    void unexpectedErrorsDoNotExposeInternalDetails() throws Exception {
        UUID id = UUID.randomUUID();
        when(bookmarkService.getById(id, OWNER_ID))
                .thenThrow(new IllegalStateException("database password must stay hidden"));

        mockMvc.perform(get("/api/bookmarks/{id}", id))
                .andExpect(status().isInternalServerError())
                .andExpect(jsonPath("$.detail").value("An unexpected error occurred."))
                .andExpect(org.springframework.test.web.servlet.result.MockMvcResultMatchers.content()
                        .string(org.hamcrest.Matchers.not(org.hamcrest.Matchers.containsString("database password"))));
    }

    private BookmarkResponse response(UUID id) {
        return response(id, false);
    }

    private BookmarkResponse response(UUID id, boolean isFavorite) {
        return new BookmarkResponse(
                id,
                "https://example.com/article",
                null,
                null,
                null,
                null,
                isFavorite,
                null,
                List.of(),
                Instant.parse("2026-01-01T00:00:00Z"),
                Instant.parse("2026-01-01T00:00:00Z")
        );
    }
}
