package com.springshorturl.ratelimit;

import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.data.redis.RedisConnectionFailureException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.RedisScript;
import org.springframework.mock.web.MockFilterChain;
import org.springframework.mock.web.MockHttpServletRequest;
import org.springframework.mock.web.MockHttpServletResponse;

import java.time.Duration;
import java.util.List;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertNull;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.ArgumentMatchers.eq;
import static org.mockito.Mockito.verifyNoInteractions;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class RateLimitFilterTest {

    @Mock
    private StringRedisTemplate redisTemplate;

    private RateLimitFilter filter;

    private final MockHttpServletResponse response = new MockHttpServletResponse();
    private final MockFilterChain chain = new MockFilterChain();

    @BeforeEach
    void setUp() {
        filter = new RateLimitFilter(redisTemplate, Duration.ofMinutes(1), 2, 5);
    }

    @Test
    void requestWithinTheLimitPasses() throws Exception {
        givenCount("rate-limit:request:127.0.0.1", 5);

        filter.doFilter(request("GET", "/abc123"), response, chain);

        assertNotNull(chain.getRequest());
    }

    @Test
    void requestOverTheLimitGets429WithRetryAfter() throws Exception {
        givenCount("rate-limit:request:127.0.0.1", 6);

        filter.doFilter(request("GET", "/abc123"), response, chain);

        assertEquals(429, response.getStatus());
        assertEquals("30", response.getHeader("Retry-After"));
        assertNull(chain.getRequest());
    }

    @Test
    void creationUsesItsOwnStricterLimit() throws Exception {
        givenCount("rate-limit:create:127.0.0.1", 3);

        filter.doFilter(request("POST", "/api/urls"), response, chain);

        assertEquals(429, response.getStatus());
    }

    @Test
    void encodedCreationPathStillCountsAsCreation() throws Exception {
        givenCount("rate-limit:create:127.0.0.1", 3);

        filter.doFilter(request("POST", "/api/%75rls"), response, chain);

        assertEquals(429, response.getStatus());
    }

    @Test
    void actuatorIsNotCounted() throws Exception {
        filter.doFilter(request("GET", "/actuator/health"), response, chain);

        assertNotNull(chain.getRequest());
        verifyNoInteractions(redisTemplate);
    }

    @Test
    void requestPassesWhenRedisIsUnavailable() throws Exception {
        when(redisTemplate.execute(any(), eq(List.of("rate-limit:request:127.0.0.1")), eq("60000")))
                .thenThrow(new RedisConnectionFailureException("down"));

        filter.doFilter(request("GET", "/abc123"), response, chain);

        assertNotNull(chain.getRequest());
    }

    private static MockHttpServletRequest request(String method, String path) {
        return new MockHttpServletRequest(method, path);
    }

    @SuppressWarnings("unchecked")
    private void givenCount(String key, long count) {
        when(redisTemplate.execute(any(RedisScript.class), eq(List.of(key)), eq("60000")))
                .thenReturn(List.of(count, 29_500L));
    }
}
