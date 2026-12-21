package com.springshorturl;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.HttpHeaders;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultActions;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {
        "app.cors.allowed-origins=https://app.example.com",
        "app.rate-limit.create-requests=1"})
@AutoConfigureMockMvc
@Import(TestcontainersConfig.class)
class CorsIT {

    private static final String ORIGIN = "https://app.example.com";

    @Autowired
    private MockMvc mvc;

    @Test
    void preflightIsAllowedAndNotCounted() throws Exception {
        for (int i = 0; i < 3; i++) {
            mvc.perform(options("/api/urls")
                            .header(HttpHeaders.ORIGIN, ORIGIN)
                            .header(HttpHeaders.ACCESS_CONTROL_REQUEST_METHOD, "POST")
                            .header(HttpHeaders.ACCESS_CONTROL_REQUEST_HEADERS, "content-type"))
                    .andExpect(status().isOk())
                    .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, ORIGIN));
        }
    }

    @Test
    void theFrontendCanReadARateLimitResponse() throws Exception {
        create(ORIGIN).andExpect(status().isOk());

        create(ORIGIN)
                .andExpect(status().isTooManyRequests())
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_ALLOW_ORIGIN, ORIGIN))
                .andExpect(header().string(HttpHeaders.ACCESS_CONTROL_EXPOSE_HEADERS, HttpHeaders.RETRY_AFTER));
    }

    @Test
    void otherOriginsAreRejected() throws Exception {
        create("https://evil.example.com").andExpect(status().isForbidden());
    }

    private ResultActions create(String origin) throws Exception {
        return mvc.perform(post("/api/urls")
                .header(HttpHeaders.ORIGIN, origin)
                .contentType(MediaType.APPLICATION_JSON)
                .content("{\"originalUrl\":\"https://example.com\"}"));
    }
}
