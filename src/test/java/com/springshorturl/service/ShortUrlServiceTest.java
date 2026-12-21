package com.springshorturl.service;

import com.springshorturl.dto.CreateShortUrlResponse;
import com.springshorturl.dto.GetShortUrlAnalyticsResponse;
import com.springshorturl.dto.GetShortUrlMetadataResponse;
import com.springshorturl.entity.ShortUrl;
import com.springshorturl.repository.ShortUrlRepository;
import com.springshorturl.util.ShortCodeGenerator;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.ArgumentCaptor;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.test.util.ReflectionTestUtils;

import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ShortUrlServiceTest {

    private static final String CODE = "abc123";
    private static final String TARGET = "https://example.com/page";
    private static final LocalDateTime CREATED = LocalDateTime.of(2026, 1, 2, 3, 4);
    private static final LocalDateTime EXPIRES = CREATED.plusDays(7);

    @Mock
    private ShortUrlRepository repository;

    @Mock
    private ShortCodeGenerator shortCodeGenerator;

    @InjectMocks
    private ShortUrlService service;

    @Test
    void createSavesTheLinkAndReturnsItsShortUrl() {
        when(shortCodeGenerator.generateShortCode()).thenReturn(CODE);
        ReflectionTestUtils.setField(service, "baseUrl", "https://sho.rt/");

        CreateShortUrlResponse response = service.createShortUrl(TARGET);

        ArgumentCaptor<ShortUrl> saved = ArgumentCaptor.forClass(ShortUrl.class);
        verify(repository).save(saved.capture());
        assertEquals(TARGET, saved.getValue().getOriginalUrl());
        assertEquals(CODE, saved.getValue().getShortCode());
        assertEquals(0L, saved.getValue().getClickCount());
        assertNotNull(saved.getValue().getCreatedAt());
        assertNull(saved.getValue().getExpiresAt());
        assertEquals(CODE, response.getShortCode());
        assertEquals("https://sho.rt/" + CODE, response.getShortUrl());
    }

    @Test
    void metadataMapsEveryStoredField() {
        when(repository.findByShortCode(CODE)).thenReturn(Optional.of(storedLink()));

        GetShortUrlMetadataResponse metadata = service.getShortUrlMetadata(CODE).orElseThrow();

        assertEquals(TARGET, metadata.getOriginalUrl());
        assertEquals(CODE, metadata.getShortCode());
        assertEquals(CREATED, metadata.getCreatedAt());
        assertEquals(EXPIRES, metadata.getExpiresAt());
        assertEquals(5L, metadata.getClickCount());
    }

    @Test
    void analyticsMapsCountAndDates() {
        when(repository.findByShortCode(CODE)).thenReturn(Optional.of(storedLink()));

        GetShortUrlAnalyticsResponse analytics = service.getShortUrlAnalytics(CODE).orElseThrow();

        assertEquals(5L, analytics.getClickCount());
        assertEquals(CREATED, analytics.getCreatedAt());
        assertEquals(EXPIRES, analytics.getExpiresAt());
    }

    @Test
    void unknownCodeGivesEmptyResults() {
        when(repository.findByShortCode(CODE)).thenReturn(Optional.empty());

        assertTrue(service.getShortUrlMetadata(CODE).isEmpty());
        assertTrue(service.getShortUrlAnalytics(CODE).isEmpty());
    }

    private static ShortUrl storedLink() {
        ShortUrl url = new ShortUrl();
        url.setOriginalUrl(TARGET);
        url.setShortCode(CODE);
        url.setCreatedAt(CREATED);
        url.setExpiresAt(EXPIRES);
        url.setClickCount(5L);
        return url;
    }
}
