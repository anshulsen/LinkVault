package com.linkvault.controller;

import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.delete;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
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

import com.linkvault.dto.CollectionPageResponse;
import com.linkvault.dto.CollectionResponse;
import com.linkvault.exception.ApiExceptionHandler;
import com.linkvault.exception.BadRequestException;
import com.linkvault.exception.ResourceNotFoundException;
import com.linkvault.service.CollectionService;

class CollectionControllerTest {

    private static final String OWNER_ID = "test-owner";

    private CollectionService collectionService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        collectionService = org.mockito.Mockito.mock(CollectionService.class);
        LocalValidatorFactoryBean validator = new LocalValidatorFactoryBean();
        validator.afterPropertiesSet();
        mockMvc = MockMvcBuilders.standaloneSetup(new CollectionController(collectionService))
                .defaultRequest(get("/").principal(() -> OWNER_ID))
                .setControllerAdvice(new ApiExceptionHandler())
                .setValidator(validator)
                .build();
    }

    @Test
    void listUsesDefaultPagination() throws Exception {
        when(collectionService.list(0, 20, OWNER_ID))
                .thenReturn(new CollectionPageResponse(List.of(), 0, 20, 0, 0));

        mockMvc.perform(get("/api/collections"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.page").value(0))
                .andExpect(jsonPath("$.size").value(20))
                .andExpect(jsonPath("$.items").isArray());

        verify(collectionService).list(0, 20, OWNER_ID);
    }

    @Test
    void listRejectsInvalidPagination() throws Exception {
        when(collectionService.list(-1, 20, OWNER_ID))
                .thenThrow(new BadRequestException("page must be zero or greater."));
        when(collectionService.list(0, 101, OWNER_ID))
                .thenThrow(new BadRequestException("size must be between 1 and 100."));

        mockMvc.perform(get("/api/collections").queryParam("page", "-1"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.detail").value("page must be zero or greater."));

        mockMvc.perform(get("/api/collections").queryParam("size", "101"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.status").value(400))
                .andExpect(jsonPath("$.detail").value("size must be between 1 and 100."));
    }

    @Test
    void createReturnsCreatedLocationAndDto() throws Exception {
        UUID id = UUID.randomUUID();
        when(collectionService.create(any(), org.mockito.ArgumentMatchers.eq(OWNER_ID))).thenReturn(response(id, "Reading", "Saved articles"));

        mockMvc.perform(post("/api/collections")
                        .contentType("application/json")
                        .content("""
                                {"name":"  Reading  ","description":"Saved articles"}
                                """))
                .andExpect(status().isCreated())
                .andExpect(header().string("Location", "/api/collections/" + id))
                .andExpect(jsonPath("$.id").value(id.toString()))
                .andExpect(jsonPath("$.name").value("Reading"))
                .andExpect(jsonPath("$.description").value("Saved articles"));

        verify(collectionService).create(org.mockito.ArgumentMatchers.argThat(request ->
                request.getName().equals("  Reading  ")
                        && request.getDescription().equals("Saved articles")), org.mockito.ArgumentMatchers.eq(OWNER_ID));
    }

    @Test
    void createRejectsBlankNameBeforeCallingService() throws Exception {
        mockMvc.perform(post("/api/collections")
                        .contentType("application/json")
                        .content("{\"name\":\"  \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").exists());

        verifyNoInteractions(collectionService);
    }

    @Test
    void getReturnsCollectionDto() throws Exception {
        UUID id = UUID.randomUUID();
        when(collectionService.getById(id, OWNER_ID)).thenReturn(response(id, "Reading", "Books"));

        mockMvc.perform(get("/api/collections/{id}", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id.toString()))
                .andExpect(jsonPath("$.name").value("Reading"))
                .andExpect(jsonPath("$.description").value("Books"))
                .andExpect(jsonPath("$.bookmarks").doesNotExist());
    }

    @Test
    void putReplacesCollectionAndReturnsDto() throws Exception {
        UUID id = UUID.randomUUID();
        when(collectionService.update(eq(id), any(), org.mockito.ArgumentMatchers.eq(OWNER_ID)))
                .thenReturn(response(id, "Work", null));

        mockMvc.perform(put("/api/collections/{id}", id)
                        .contentType("application/json")
                        .content("{\"name\":\"Work\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Work"))
                .andExpect(jsonPath("$.description").value(org.hamcrest.Matchers.nullValue()));

        verify(collectionService).update(eq(id), org.mockito.ArgumentMatchers.argThat(request ->
                request.getName().equals("Work") && request.getDescription() == null), org.mockito.ArgumentMatchers.eq(OWNER_ID));
    }

    @Test
    void putRejectsBlankName() throws Exception {
        mockMvc.perform(put("/api/collections/{id}", UUID.randomUUID())
                        .contentType("application/json")
                        .content("{\"name\":\" \"}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.errors.name").exists());

        verifyNoInteractions(collectionService);
    }

    @Test
    void missingCollectionReturnsProblemDetailNotFound() throws Exception {
        UUID id = UUID.randomUUID();
        when(collectionService.getById(id, OWNER_ID))
                .thenThrow(new ResourceNotFoundException("Collection not found: " + id));

        mockMvc.perform(get("/api/collections/{id}", id))
                .andExpect(status().isNotFound())
                .andExpect(jsonPath("$.status").value(404))
                .andExpect(jsonPath("$.detail").value("Collection not found: " + id));
    }

    @Test
    void deleteReturnsNoContent() throws Exception {
        UUID id = UUID.randomUUID();

        mockMvc.perform(delete("/api/collections/{id}", id))
                .andExpect(status().isNoContent());

        verify(collectionService).delete(id, OWNER_ID);
    }

    private CollectionResponse response(UUID id, String name, String description) {
        return new CollectionResponse(
                id,
                name,
                description,
                Instant.parse("2026-01-01T00:00:00Z"),
                Instant.parse("2026-01-01T00:00:00Z")
        );
    }
}
