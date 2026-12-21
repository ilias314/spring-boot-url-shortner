package com.springshorturl.util;

import com.springshorturl.repository.ShortUrlRepository;
import org.junit.jupiter.api.RepeatedTest;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.anyString;
import static org.mockito.Mockito.times;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class ShortCodeGeneratorTest {

    @Mock
    private ShortUrlRepository repository;

    @InjectMocks
    private ShortCodeGenerator generator;

    @RepeatedTest(50)
    void codeIsSixToEightAlphanumericCharacters() {
        String code = generator.generateShortCode();

        assertTrue(code.matches("[A-Za-z0-9]{6,8}"), code);
    }

    @Test
    void retriesAfterACollision() {
        when(repository.existsByShortCode(anyString())).thenReturn(true, true, false);

        generator.generateShortCode();

        verify(repository, times(3)).existsByShortCode(anyString());
    }

    @Test
    void givesUpAfterFiveCollisions() {
        when(repository.existsByShortCode(anyString())).thenReturn(true);

        assertThrows(IllegalStateException.class, generator::generateShortCode);
        verify(repository, times(5)).existsByShortCode(anyString());
    }
}
