package com.swp391.jlpt.platform;

import java.util.UUID;

import org.slf4j.LoggerFactory;
import org.springframework.dao.DataAccessException;
import org.springframework.dao.DataIntegrityViolationException;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.http.converter.HttpMessageNotReadableException;
import org.springframework.web.bind.MissingRequestValueException;
import org.springframework.web.bind.annotation.ExceptionHandler;
import org.springframework.web.bind.annotation.RestControllerAdvice;
import org.springframework.web.method.annotation.MethodArgumentTypeMismatchException;
import org.springframework.web.multipart.MaxUploadSizeExceededException;

@RestControllerAdvice(basePackages = {
    "com.swp391.jlpt.account", "com.swp391.jlpt.practice",
    "com.swp391.jlpt.curriculum", "com.swp391.jlpt.classes"
})
public class PlatformErrors {
    @ExceptionHandler(ApiException.class)
    ResponseEntity<ErrorBody> expected(ApiException error) {
        return respond(error.status(), error.errorCode(), error.getMessage());
    }

    @ExceptionHandler({HttpMessageNotReadableException.class, MissingRequestValueException.class,
        MethodArgumentTypeMismatchException.class})
    ResponseEntity<ErrorBody> malformed(Exception ignored) {
        return respond(HttpStatus.BAD_REQUEST, "INVALID_INPUT", "Dữ liệu yêu cầu chưa hợp lệ.");
    }

    @ExceptionHandler(MaxUploadSizeExceededException.class)
    ResponseEntity<ErrorBody> uploadTooLarge(MaxUploadSizeExceededException ignored) {
        return respond(HttpStatus.PAYLOAD_TOO_LARGE, "UPLOAD_TOO_LARGE", "Tệp vượt giới hạn dung lượng.");
    }

    @ExceptionHandler(DataIntegrityViolationException.class)
    ResponseEntity<ErrorBody> conflict(DataIntegrityViolationException ignored) {
        return respond(HttpStatus.CONFLICT, "DATA_CONFLICT", "Dữ liệu bị trùng hoặc không còn phù hợp.");
    }

    @ExceptionHandler(DataAccessException.class)
    ResponseEntity<ErrorBody> unavailable(DataAccessException error) {
        String id = UUID.randomUUID().toString();
        LoggerFactory.getLogger(PlatformErrors.class).error("Database request {} failed: {}", id,
                error.getClass().getSimpleName());
        return ResponseEntity.internalServerError().body(
                new ErrorBody("DATABASE_ERROR", "Không thể xử lý dữ liệu. Vui lòng thử lại.", id));
    }

    private ResponseEntity<ErrorBody> respond(HttpStatus status, String code, String message) {
        return ResponseEntity.status(status).body(new ErrorBody(code, message, UUID.randomUUID().toString()));
    }

    record ErrorBody(String error_code, String message, String request_id) { }
}
