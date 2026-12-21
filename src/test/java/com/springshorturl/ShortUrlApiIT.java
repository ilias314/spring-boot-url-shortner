package com.springshorturl;

import com.jayway.jsonpath.JsonPath;
import com.springshorturl.entity.ShortUrl;
import com.springshorturl.repository.ShortUrlRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.data.redis.connection.RedisConnection;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@Import(TestcontainersConfig.class)
class ShortUrlApiIT {

    private static final String TARGET = "https://example.com/page";

    @Autowired
    private MockMvc mvc;

    @Autowired
    private ShortUrlRepository repository;

    @Autowired
    private RedisTemplate<String, String> redisTemplate;

    @BeforeEach
    void emptyDatabaseAndCache() {
        repository.deleteAll();
        try (RedisConnection connection = redisTemplate.getConnectionFactory().getConnection()) {
            connection.serverCommands().flushDb();
        }
    }

    @Test
    void createdLinkIsStoredAndReadable() throws Exception {
        String code = createLink(TARGET);

        assertEquals(TARGET, repository.findByShortCode(code).orElseThrow().getOriginalUrl());
        mvc.perform(get("/api/urls/{code}", code))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.originalUrl").value(TARGET))
                .andExpect(jsonPath("$.shortCode").value(code))
                .andExpect(jsonPath("$.clickCount").value(0));
    }

    @Test
    void blankUrlIsRejectedAndNotStored() throws Exception {
        mvc.perform(post("/api/urls").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"originalUrl\":\"\"}"))
                .andExpect(status().isBadRequest());

        assertEquals(0, repository.count());
    }

    @Test
    void unknownCodeIsNotFoundEverywhere() throws Exception {
        mvc.perform(get("/missing1")).andExpect(status().isNotFound());
        mvc.perform(get("/api/urls/missing1")).andExpect(status().isNotFound());
        mvc.perform(get("/api/urls/missing1/analytics")).andExpect(status().isNotFound());
    }

    @Test
    void redirectCachesTheTargetAndCountsCachedVisits() throws Exception {
        String code = createLink(TARGET);
        assertNull(redisTemplate.opsForValue().get(code));

        visit(code);
        assertEquals(TARGET, redisTemplate.opsForValue().get(code));
        visit(code);

        mvc.perform(get("/api/urls/{code}/analytics", code))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.clickCount").value(2));
    }

    @Test
    void concurrentVisitsAreAllCounted() throws Exception {
        String code = createLink(TARGET);
        ExecutorService executor = Executors.newFixedThreadPool(8);
        try {
            List<Future<?>> visits = new ArrayList<>();
            for (int i = 0; i < 40; i++) {
                visits.add(executor.submit(() -> {
                    visit(code);
                    return null;
                }));
            }
            for (Future<?> visit : visits) {
                visit.get(30, TimeUnit.SECONDS);
            }
        } finally {
            executor.shutdownNow();
        }

        assertEquals(40L, repository.findByShortCode(code).orElseThrow().getClickCount());
    }

    @Test
    void expiredLinkIsGoneAndStaysOutOfTheCache() throws Exception {
        storeLink("expired1", LocalDateTime.now().minusMinutes(1));

        mvc.perform(get("/expired1")).andExpect(status().isGone());

        assertNull(redisTemplate.opsForValue().get("expired1"));
        assertEquals(0L, repository.findByShortCode("expired1").orElseThrow().getClickCount());
    }

    @Test
    void cacheEntryGetsTheRemainingLifetimeOfTheLink() throws Exception {
        storeLink("expires1", LocalDateTime.now().plusHours(1));

        visit("expires1");

        long seconds = redisTemplate.getExpire("expires1", TimeUnit.SECONDS);
        assertTrue(seconds > 3500 && seconds <= 3600, "TTL was " + seconds);
    }

    @Test
    void databaseRefusesADuplicateShortCode() {
        storeLink("same1234", null);

        assertThrows(DataIntegrityViolationException.class, () -> storeLink("same1234", null));
    }

    private String createLink(String target) throws Exception {
        String body = mvc.perform(post("/api/urls").contentType(MediaType.APPLICATION_JSON)
                        .content("{\"originalUrl\":\"" + target + "\"}"))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        return JsonPath.read(body, "$.shortCode");
    }

    private void visit(String code) throws Exception {
        mvc.perform(get("/{code}", code))
                .andExpect(status().isFound())
                .andExpect(header().string(HttpHeaders.LOCATION, TARGET));
    }

    private void storeLink(String code, LocalDateTime expiresAt) {
        ShortUrl url = new ShortUrl();
        url.setOriginalUrl(TARGET);
        url.setShortCode(code);
        url.setCreatedAt(LocalDateTime.now());
        url.setExpiresAt(expiresAt);
        repository.saveAndFlush(url);
    }
}
