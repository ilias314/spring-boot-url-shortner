package com.springshorturl.controller;

import com.springshorturl.entity.ShortUrl;
import com.springshorturl.repository.ShortUrlRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.data.redis.core.ValueOperations;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;

import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.argThat;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class RedirectControllerTest {

    private static final String CODE = "abc123";
    private static final String TARGET = "https://example.com/page";

    @Mock
    private ShortUrlRepository repository;

    @Mock
    private RedisTemplate<String, String> redisTemplate;

    @Mock
    private ValueOperations<String, String> cache;

    @InjectMocks
    private RedirectController controller;

    @Test
    void cachedRedirectCountsTheClick() {
        when(redisTemplate.opsForValue()).thenReturn(cache);
        when(cache.get(CODE)).thenReturn(TARGET);

        ResponseEntity<Void> response = controller.redirect(CODE);

        assertEquals(HttpStatus.FOUND, response.getStatusCode());
        assertEquals(TARGET, response.getHeaders().getFirst("Location"));
        verify(repository).incrementClickCount(CODE);
        verify(repository, never()).findByShortCode(CODE);
    }

    @Test
    void cacheMissCountsTheClickAndCachesWithoutExpiry() {
        givenStoredLink(null);

        ResponseEntity<Void> response = controller.redirect(CODE);

        assertEquals(HttpStatus.FOUND, response.getStatusCode());
        verify(cache).set(CODE, TARGET);
        verify(repository).incrementClickCount(CODE);
    }

    @Test
    void cacheEntryDoesNotOutliveTheLink() {
        givenStoredLink(LocalDateTime.now().plusHours(1));

        controller.redirect(CODE);

        verify(cache).set(eq(CODE), eq(TARGET), argThat((Duration ttl) ->
                !ttl.isNegative() && !ttl.isZero() && ttl.compareTo(Duration.ofHours(1)) <= 0));
        verify(repository).incrementClickCount(CODE);
    }

    @Test
    void expiredLinkIsGoneAndNotCountedOrCached() {
        givenStoredLink(LocalDateTime.now().minusMinutes(1));

        ResponseEntity<Void> response = controller.redirect(CODE);

        assertEquals(HttpStatus.GONE, response.getStatusCode());
        verify(repository, never()).incrementClickCount(CODE);
        verify(cache, never()).set(eq(CODE), eq(TARGET));
    }

    @Test
    void unknownCodeIsNotFound() {
        when(redisTemplate.opsForValue()).thenReturn(cache);
        when(repository.findByShortCode(CODE)).thenReturn(Optional.empty());

        ResponseEntity<Void> response = controller.redirect(CODE);

        assertTrue(response.getStatusCode().isSameCodeAs(HttpStatus.NOT_FOUND));
        verify(repository, never()).incrementClickCount(CODE);
    }

    private void givenStoredLink(LocalDateTime expiresAt) {
        ShortUrl url = new ShortUrl();
        url.setOriginalUrl(TARGET);
        url.setShortCode(CODE);
        url.setExpiresAt(expiresAt);
        when(redisTemplate.opsForValue()).thenReturn(cache);
        when(repository.findByShortCode(CODE)).thenReturn(Optional.of(url));
    }
}
