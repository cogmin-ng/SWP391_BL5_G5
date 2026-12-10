package com.swp391.jlpt.curriculum;

import com.swp391.jlpt.platform.ApiException;
import org.springframework.http.HttpStatus;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

final class CurriculumValues {
    static final List<String> SECTIONS = List.of("VOCABULARY", "GRAMMAR_READING", "LISTENING");

    private CurriculumValues() {}

    static ApiException bad(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, "INVALID_CURRICULUM_INPUT", message);
    }

    static ApiException missing(String name) {
        return new ApiException(HttpStatus.NOT_FOUND, "CURRICULUM_NOT_FOUND", "Không tìm thấy " + name + ".");
    }

    static ApiException conflict(String message) {
        return new ApiException(HttpStatus.CONFLICT, "CURRICULUM_CONFLICT", message);
    }

    static Map<String, Object> params(Object... pairs) {
        Map<String, Object> values = new LinkedHashMap<>();
        for (int index = 0; index < pairs.length; index += 2) {
            values.put((String) pairs[index], pairs[index + 1]);
        }
        return values;
    }

    static String text(Map<String, Object> body, String key, int limit, boolean required) {
        Object value = body.get(key);
        if (value == null || value instanceof String string && string.isBlank()) {
            if (required) throw bad("Thiếu trường " + key + ".");
            return null;
        }
        if (!(value instanceof String string) || string.strip().length() > limit) {
            throw bad("Trường " + key + " phải là chuỗi không quá " + limit + " ký tự.");
        }
        return string.strip();
    }

    static String choice(Map<String, Object> body, String key, String... allowed) {
        String value = text(body, key, 40, true);
        if (!List.of(allowed).contains(value)) throw bad("Giá trị " + key + " không hợp lệ.");
        return value;
    }

    static String level(Map<String, Object> body) {
        return choice(body, "levelCode", "N5", "N4");
    }

    static long number(Object value, String name, long min, long max) {
        long result;
        try {
            result = new java.math.BigDecimal(String.valueOf(value)).longValueExact();
        } catch (ArithmeticException | NumberFormatException error) {
            throw bad("Trường " + name + " phải là số nguyên.");
        }
        if (result < min || result > max) throw bad("Trường " + name + " nằm ngoài giới hạn.");
        return result;
    }

    static Long id(Map<String, Object> body, String key, boolean required) {
        return !required && body.get(key) == null ? null : number(body.get(key), key, 1, Long.MAX_VALUE);
    }

    static int integer(Map<String, Object> body, String key, int min, int max) {
        return (int) number(body.get(key), key, min, max);
    }

    static boolean bool(Map<String, Object> body, String key) {
        Object value = body.get(key);
        if (value == null) return false;
        if (value instanceof Boolean flag) return flag;
        if (value instanceof String valueText && List.of("true", "false").contains(valueText)) {
            return Boolean.parseBoolean(valueText);
        }
        throw bad("Trường " + key + " phải là true hoặc false.");
    }

    static Map<String, Object> object(Object value, String name) {
        if (!(value instanceof Map<?, ?> map)) throw bad("Trường " + name + " phải là đối tượng JSON.");
        Map<String, Object> result = new LinkedHashMap<>();
        map.forEach((key, entry) -> result.put(String.valueOf(key), entry));
        return result;
    }

    static List<?> list(Map<String, Object> body, String key, int min, int max) {
        Object value = body.getOrDefault(key, List.of());
        if (!(value instanceof List<?> list) || list.size() < min || list.size() > max) {
            throw bad("Trường " + key + " phải có " + min + "–" + max + " mục.");
        }
        return list;
    }

    static UUID uuid(Map<String, Object> body, String key) {
        try {
            return UUID.fromString(text(body, key, 36, true));
        } catch (IllegalArgumentException error) {
            throw bad("Trường " + key + " phải là UUID.");
        }
    }

    static String media(Map<String, Object> body, String key) {
        String value = text(body, key, 300, false);
        if (value != null && value.matches(CurriculumMediaController.KEY_PREFIX + "[0-9a-f-]{36}")) return value;
        if ("audioKey".equals(key) && value != null && value.matches("/learning-audio/[a-zA-Z0-9_-]+\\.mp3")) return value;
        if (value != null && (!value.matches("[\\p{Alnum}_./-]+") || value.contains("..") || value.startsWith("/"))) {
            throw bad("Trường " + key + " phải là khóa tệp tương đối hợp lệ.");
        }
        return value;
    }
}
