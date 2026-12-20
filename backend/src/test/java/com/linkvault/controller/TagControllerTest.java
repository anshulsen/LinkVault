package com.linkvault.controller;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.linkvault.dto.BookmarkTagResponse;
import com.linkvault.dto.CreateTagRequest;
import com.linkvault.service.TagService;

class TagControllerTest {

    private static final String OWNER_ID = "test-owner";

    private TagService tagService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        tagService = mock(TagService.class);
        mockMvc = MockMvcBuilders.standaloneSetup(new TagController(tagService))
                .defaultRequest(get("/").principal(() -> OWNER_ID))
                .build();
    }

    @Test
    void listsAvailableTagsUsingTheExistingTagResponseShape() throws Exception {
        UUID id = UUID.randomUUID();
        when(tagService.list(OWNER_ID)).thenReturn(List.of(new BookmarkTagResponse(id, "Java")));

        mockMvc.perform(get("/api/tags"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(id.toString()))
                .andExpect(jsonPath("$[0].name").value("Java"));

        verify(tagService).list(OWNER_ID);
    }

    @Test
    void retrievesTagByIdForTheAuthenticatedOwner() throws Exception {
        UUID id = UUID.randomUUID();
        when(tagService.getById(id, OWNER_ID)).thenReturn(new BookmarkTagResponse(id, "Java"));

        mockMvc.perform(get("/api/tags/{id}", id))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.id").value(id.toString()))
                .andExpect(jsonPath("$.name").value("Java"));
    }

    @Test
    void createsTagForTheAuthenticatedOwnerWithoutAcceptingOwnerId() throws Exception {
        UUID id = UUID.randomUUID();
        when(tagService.create(org.mockito.ArgumentMatchers.any(), org.mockito.ArgumentMatchers.eq(OWNER_ID)))
                .thenReturn(new BookmarkTagResponse(id, "Java"));

        mockMvc.perform(post("/api/tags")
                        .contentType("application/json")
                        .content("{\"name\":\" Java \",\"owner_id\":\"attacker-owner\"}"))
                .andExpect(status().isCreated())
                .andExpect(jsonPath("$.id").value(id.toString()))
                .andExpect(jsonPath("$.name").value("Java"));
    }
}
