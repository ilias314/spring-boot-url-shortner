package com.springshorturl;

import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.request.RequestPostProcessor;

import static org.hamcrest.Matchers.hasItem;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest(properties = {"app.rate-limit.create-requests=2", "app.rate-limit.requests=3"})
@AutoConfigureMockMvc
@Import(TestcontainersConfig.class)
class ObservabilityAndRateLimitIT {

    @Autowired
    private MockMvc mvc;

    @Test
    void healthIsUpWithoutExposingDetails() throws Exception {
        mvc.perform(get("/actuator/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("UP"))
                .andExpect(jsonPath("$.components").doesNotExist());
    }

    @Test
    void metricsAreExposedButOtherEndpointsAreNot() throws Exception {
        mvc.perform(get("/actuator/metrics"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.names", hasItem("jvm.memory.used")));
        mvc.perform(get("/actuator/env")).andExpect(status().isNotFound());
    }

    @Test
    void requestsAreLimitedPerIp() throws Exception {
        for (int i = 0; i < 3; i++) {
            mvc.perform(get("/missing1").with(ip("10.0.0.1"))).andExpect(status().isNotFound());
        }
        mvc.perform(get("/missing1").with(ip("10.0.0.1")))
                .andExpect(status().isTooManyRequests())
                .andExpect(header().exists("Retry-After"));

        mvc.perform(get("/missing1").with(ip("10.0.0.2"))).andExpect(status().isNotFound());
        mvc.perform(get("/actuator/health").with(ip("10.0.0.1"))).andExpect(status().isOk());
    }

    @Test
    void creationHasAStricterLimit() throws Exception {
        for (int i = 0; i < 2; i++) {
            createFrom("10.0.0.3", 200);
        }
        createFrom("10.0.0.3", 429);
    }

    private void createFrom(String address, int expectedStatus) throws Exception {
        mvc.perform(post("/api/urls").with(ip(address)).contentType(MediaType.APPLICATION_JSON)
                        .content("{\"originalUrl\":\"https://example.com\"}"))
                .andExpect(status().is(expectedStatus));
    }

    private static RequestPostProcessor ip(String address) {
        return request -> {
            request.setRemoteAddr(address);
            return request;
        };
    }
}
