package com.travelai.backend.security;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;
import org.springframework.http.*;
import java.time.format.DateTimeParseException;
import java.util.Map;

@RestControllerAdvice
public class ApiErrors {
    private static final Logger log = LoggerFactory.getLogger(ApiErrors.class);
    @ExceptionHandler(ResponseStatusException.class)
    public ResponseEntity<?> status(ResponseStatusException ex) {
        return problem(ex.getStatusCode(), ex.getReason()==null?"Request rejected":ex.getReason());
    }
    @ExceptionHandler(org.springframework.http.converter.HttpMessageNotReadableException.class)
    public ResponseEntity<?> unreadable() {
        return problem(HttpStatus.BAD_REQUEST, "A valid JSON request body is required");
    }
    @ExceptionHandler({org.springframework.web.bind.ServletRequestBindingException.class,
            org.springframework.web.multipart.support.MissingServletRequestPartException.class})
    public ResponseEntity<?> missingField() {
        return problem(HttpStatus.BAD_REQUEST, "A required request field is missing");
    }
    @ExceptionHandler(org.springframework.web.multipart.MaxUploadSizeExceededException.class)
    public ResponseEntity<?> oversized() {
        return problem(HttpStatus.PAYLOAD_TOO_LARGE, "Image upload exceeds the size limit");
    }
    private ResponseEntity<?> problem(HttpStatusCode status, String detail) {
        String safeDetail = detail == null ? "Request rejected" : detail;
        return ResponseEntity.status(status).contentType(MediaType.APPLICATION_PROBLEM_JSON).body(Map.of(
                "type", "about:blank", "title", HttpStatus.valueOf(status.value()).getReasonPhrase(),
                "status", status.value(), "detail", safeDetail,
                "message", safeDetail, "code", status.value()));
    }
    @ExceptionHandler({IllegalArgumentException.class,ArithmeticException.class})
    public ResponseEntity<?> invalid(RuntimeException ex) {
        return problem(HttpStatus.BAD_REQUEST, ex instanceof ArithmeticException?"Amount or duration exceeds supported arithmetic":ex.getMessage());
    }
    @ExceptionHandler(DateTimeParseException.class)
    public ResponseEntity<?> invalidDate(DateTimeParseException ex) {
        return problem(HttpStatus.BAD_REQUEST, "Định dạng ngày không hợp lệ (YYYY-MM-DD).");
    }
    @ExceptionHandler(Exception.class)
    public ResponseEntity<?> unexpected(Exception ex) {
        log.error("Unhandled backend error ({})", ex.getClass().getSimpleName(), ex);
        return problem(HttpStatus.INTERNAL_SERVER_ERROR, "Hệ thống gặp sự cố tạm thời. Vui lòng thử lại sau.");
    }
}
