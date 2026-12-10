package com.swp391.jlpt.classes;

import com.swp391.jlpt.platform.ApiException;
import java.time.OffsetDateTime;
import java.time.format.DateTimeParseException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.namedparam.MapSqlParameterSource;

final class ClassRules {
    private ClassRules() {}

    static MapSqlParameterSource params(Object... values) {
        var params = new MapSqlParameterSource();
        for (int index = 0; index < values.length; index += 2) {
            params.addValue((String) values[index], values[index + 1]);
        }
        return params;
    }

    static String required(String value, int length, String field) {
        String normalized = optional(value, length, field);
        if (normalized == null) {
            throw invalid("Cần nhập " + field + ".");
        }
        return normalized;
    }

    static String optional(String value, int length, String field) {
        if (value == null || value.isBlank()) {
            return null;
        }
        String normalized = value.strip();
        if (normalized.codePointCount(0, normalized.length()) > length) {
            throw invalid(field + " dài quá " + length + " ký tự.");
        }
        return normalized;
    }

    static OffsetDateTime futureDate(String date) {
        try {
            OffsetDateTime dueAt = OffsetDateTime.parse(required(date, 80, "hạn nộp"));
            if (dueAt.isAfter(OffsetDateTime.now())) {
                return dueAt;
            }
        } catch (DateTimeParseException illegal) {
            throw invalid("Hạn nộp phải là ngày giờ kèm múi giờ.");
        }
        throw invalid("Hạn nộp phải ở tương lai.");
    }

    static ApiException invalid(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, "INVALID_INPUT", message);
    }

    static ApiException notFound(String message) {
        return new ApiException(HttpStatus.NOT_FOUND, "NOT_FOUND", message);
    }

    static ApiException forbidden(String message) {
        return new ApiException(HttpStatus.FORBIDDEN, "FORBIDDEN", message);
    }

    static ApiException conflict(String message) {
        return new ApiException(HttpStatus.CONFLICT, "INVALID_STATE", message);
    }
}
