package com.linkvault.controller;

import static org.mockito.Mockito.mock;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

import java.util.List;
import java.util.UUID;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import com.linkvault.dto.BookmarkTagResponse;
import com.linkvault.service.TagService;

class TagControllerTest {

    private TagService tagService;
    private MockMvc mockMvc;

    @BeforeEach
    void setUp() {
        tagService = mock(TagService.class);
        mockMvc = MockMvcBuilders.standaloneSetup(new TagController(tagService)).build();
    }

    @Test
    void listsAvailableTagsUsingTheExistingTagResponseShape() throws Exception {
        UUID id = UUID.randomUUID();
        when(tagService.list()).thenReturn(List.of(new BookmarkTagResponse(id, "Java")));

        mockMvc.perform(get("/api/tags"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$[0].id").value(id.toString()))
                .andExpect(jsonPath("$[0].name").value("Java"));

        verify(tagService).list();
    }
}
