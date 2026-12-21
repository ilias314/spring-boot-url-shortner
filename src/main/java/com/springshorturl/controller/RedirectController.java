package com.springshorturl.controller;

import com.springshorturl.entity.ShortUrl;
import com.springshorturl.repository.ShortUrlRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.data.redis.core.RedisTemplate;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import java.time.Duration;
import java.time.LocalDateTime;
import java.util.Optional;

@RestController
public class RedirectController {

    @Autowired
    private ShortUrlRepository repository;

    @Autowired
    private RedisTemplate<String, String> redisTemplate;

    @GetMapping("/{shortCode}")
    public ResponseEntity<Void> redirect(@PathVariable String shortCode) {
        String originalUrl = redisTemplate.opsForValue().get(shortCode);
        if (originalUrl == null) {
            Optional<ShortUrl> opt = repository.findByShortCode(shortCode);
            if (!opt.isPresent()) {
                return ResponseEntity.notFound().build();
            }
            ShortUrl url = opt.get();
            originalUrl = url.getOriginalUrl();
            LocalDateTime expiresAt = url.getExpiresAt();
            if (expiresAt == null) {
                redisTemplate.opsForValue().set(shortCode, originalUrl);
            } else {
                Duration timeToLive = Duration.between(LocalDateTime.now(), expiresAt);
                if (timeToLive.isNegative() || timeToLive.isZero()) {
                    return ResponseEntity.status(HttpStatus.GONE).build();
                }
                // The entry must not outlive the link, since cache hits skip the expiry check
                redisTemplate.opsForValue().set(shortCode, originalUrl, timeToLive);
            }
        }
        repository.incrementClickCount(shortCode);
        return ResponseEntity.status(HttpStatus.FOUND).header(HttpHeaders.LOCATION, originalUrl).build();
    }
}
