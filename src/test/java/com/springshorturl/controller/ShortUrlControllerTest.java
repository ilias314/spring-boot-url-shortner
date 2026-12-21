package com.springshorturl.controller;

import com.springshorturl.dto.CreateShortUrlResponse;
import com.springshorturl.dto.GetShortUrlAnalyticsResponse;
import com.springshorturl.dto.GetShortUrlMetadataResponse;
import com.springshorturl.service.ShortUrlService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.setup.MockMvcBuilders;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@ExtendWith(MockitoExtension.class)
class ShortUrlControllerTest {

    private static final String CODE = "abc123";
    private static final String TARGET = "https://example.com/page";

    @Mock
    private ShortUrlService service;

    @InjectMocks
    private ShortUrlController controller;

    private MockMvc mvc;

    @BeforeEach
    void setUp() {
        mvc = MockMvcBuilders.standaloneSetup(controller).build();
    }

    @Test
    void createReturnsTheShortUrl() throws Exception {
        when(service.createShortUrl(TARGET))
                .thenReturn(new CreateShortUrlResponse(CODE, "http://localhost:8080/" + CODE));

        mvc.perform(post("/api/urls").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"originalUrl\":\"" + TARGET + "\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.shortCode").value(CODE))
                .andExpect(jsonPath("$.shortUrl").value("http://localhost:8080/" + CODE));
    }

    @Test
    void createRejectsABlankUrl() throws Exception {
        mvc.perform(post("/api/urls").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"originalUrl\":\"  \"}"))
                .andExpect(status().isBadRequest());

        verifyNoInteractions(service);
    }

    @Test
    void metadataReturnsTheStoredLink() throws Exception {
        when(service.getShortUrlMetadata(CODE)).thenReturn(Optional.of(
                new GetShortUrlMetadataResponse(TARGET, CODE, LocalDateTime.now(), null, 3L)));

        mvc.perform(get("/api/urls/{code}", CODE))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.originalUrl").value(TARGET))
                .andExpect(jsonPath("$.clickCount").value(3));
    }

    @Test
    void analyticsReturnsTheClickCount() throws Exception {
        when(service.getShortUrlAnalytics(CODE)).thenReturn(Optional.of(
                new GetShortUrlAnalyticsResponse(3L, LocalDateTime.now(), null)));

        mvc.perform(get("/api/urls/{code}/analytics", CODE))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.clickCount").value(3));
    }

    @Test
    void unknownCodeIsNotFound() throws Exception {
        when(service.getShortUrlMetadata(CODE)).thenReturn(Optional.empty());
        when(service.getShortUrlAnalytics(CODE)).thenReturn(Optional.empty());

        mvc.perform(get("/api/urls/{code}", CODE)).andExpect(status().isNotFound());
        mvc.perform(get("/api/urls/{code}/analytics", CODE)).andExpect(status().isNotFound());
    }
}
