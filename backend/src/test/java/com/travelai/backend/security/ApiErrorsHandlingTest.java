package com.travelai.backend.security;

import org.junit.jupiter.api.Test;
import org.springframework.http.ResponseEntity;

import java.time.format.DateTimeParseException;
import java.util.Map;

import static org.junit.jupiter.api.Assertions.*;

class ApiErrorsHandlingTest {
    @Test
    void dateTimeParseExceptionReturns400WithMessage() {
        ApiErrors advice = new ApiErrors();
        ResponseEntity<?> response = advice.invalidDate(new DateTimeParseException("bad", "2026-13-40", 0));
        assertEquals(400, response.getStatusCode().value());
        @SuppressWarnings("unchecked")
        Map<String, Object> body = (Map<String, Object>) response.getBody();
        assertNotNull(body);
        assertEquals(400, body.get("status"));
        assertNotNull(body.get("message"));
    }

    @Test
    void unexpectedExceptionReturns500WithoutLeakingInternalDetails() {
        ApiErrors advice = new ApiErrors();
        ResponseEntity<?> response = advice.unexpected(new RuntimeException("jdbc:postgresql://secret-internal-detail"));
        assertEquals(500, response.getStatusCode().value());
        @SuppressWarnings("unchecked")
        Map<String, Object> body = (Map<String, Object>) response.getBody();
        assertNotNull(body);
        assertEquals(500, body.get("status"));
        String message = String.valueOf(body.get("message"));
        assertFalse(message.contains("secret-internal-detail"));
        assertFalse(message.isBlank());
    }
}
