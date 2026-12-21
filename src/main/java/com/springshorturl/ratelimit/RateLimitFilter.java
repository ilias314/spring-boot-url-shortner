package com.springshorturl.ratelimit;

import jakarta.servlet.FilterChain;
import jakarta.servlet.ServletException;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.servlet.http.HttpServletResponse;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.dao.DataAccessException;
import org.springframework.data.redis.core.StringRedisTemplate;
import org.springframework.data.redis.core.script.DefaultRedisScript;
import org.springframework.data.redis.core.script.RedisScript;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;
import org.springframework.web.filter.OncePerRequestFilter;
import org.springframework.web.util.UrlPathHelper;

import java.io.IOException;
import java.time.Duration;
import java.util.List;

/**
 * Fixed-window rate limit per client IP, counted in Redis so all instances share it.
 * Link creation has its own, stricter limit. Actuator endpoints are not limited.
 */
@Component
public class RateLimitFilter extends OncePerRequestFilter {

    private static final Logger log = LoggerFactory.getLogger(RateLimitFilter.class);

    // Counting and setting the expiry in one script means a counter can't be left without a TTL.
    // Returns the request count and the milliseconds until the window ends.
    @SuppressWarnings("rawtypes")
    private static final RedisScript<List> COUNT_REQUEST = new DefaultRedisScript<>("""
            local count = redis.call('INCR', KEYS[1])
            if count == 1 then
                redis.call('PEXPIRE', KEYS[1], ARGV[1])
            end
            return { count, redis.call('PTTL', KEYS[1]) }
            """, List.class);

    private final StringRedisTemplate redisTemplate;
    private final Duration window;
    private final int createLimit;
    private final int requestLimit;

    public RateLimitFilter(StringRedisTemplate redisTemplate,
                           @Value("${app.rate-limit.window}") Duration window,
                           @Value("${app.rate-limit.create-requests}") int createLimit,
                           @Value("${app.rate-limit.requests}") int requestLimit) {
        this.redisTemplate = redisTemplate;
        this.window = window;
        this.createLimit = createLimit;
        this.requestLimit = requestLimit;
    }

    @Override
    protected boolean shouldNotFilter(HttpServletRequest request) {
        String path = path(request);
        return path.equals("/actuator") || path.startsWith("/actuator/");
    }

    @Override
    protected void doFilterInternal(HttpServletRequest request, HttpServletResponse response,
                                    FilterChain chain) throws ServletException, IOException {
        boolean create = "POST".equals(request.getMethod()) && path(request).startsWith("/api/urls");
        // The remote address, not X-Forwarded-For, which any client can forge
        String key = "rate-limit:" + (create ? "create:" : "request:") + request.getRemoteAddr();

        List<?> result;
        try {
            result = redisTemplate.execute(COUNT_REQUEST, List.of(key), String.valueOf(window.toMillis()));
        } catch (DataAccessException e) {
            // Without Redis there is nothing to count with; let the request through
            log.warn("Rate limit check failed: {}", e.getMessage());
            chain.doFilter(request, response);
            return;
        }

        long count = (Long) result.get(0);
        if (count > (create ? createLimit : requestLimit)) {
            long millisLeft = (Long) result.get(1);
            response.setStatus(HttpStatus.TOO_MANY_REQUESTS.value());
            response.setHeader(HttpHeaders.RETRY_AFTER, String.valueOf(Math.max(1, (millisLeft + 999) / 1000)));
            return;
        }
        chain.doFilter(request, response);
    }

    // Decoded and normalised the same way as for routing, so an encoded path can't pick another limit
    private static String path(HttpServletRequest request) {
        return UrlPathHelper.defaultInstance.getPathWithinApplication(request);
    }
}
