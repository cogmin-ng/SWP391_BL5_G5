package com.swp391.jlpt.account;

import com.swp391.jlpt.platform.ApiException;
import org.springframework.http.HttpStatus;

import java.nio.charset.StandardCharsets;
import java.util.Locale;
import java.util.Set;
import java.util.regex.Pattern;

final class AccountInputs {
    private static final Pattern EMAIL = Pattern.compile("^[^@\\s]+@[^@\\s]+\\.[^@\\s]+$");

    private AccountInputs() {
    }

    static String text(String value, String label, int limit) {
        if (value == null || value.isBlank() || value.length() > limit || value.indexOf('\0') >= 0) {
            throw invalid(label + " phải có từ 1 đến " + limit + " ký tự.");
        }
        return value.strip();
    }

    static String email(String value) {
        String address = text(value, "Email", 254).toLowerCase(Locale.ROOT);
        if (!EMAIL.matcher(address).matches()) {
            throw invalid("Địa chỉ email không hợp lệ.");
        }
        return address;
    }

    static String password(String value) {
        if (value == null || value.codePointCount(0, value.length()) < 8 || value.indexOf('\0') >= 0
                || value.getBytes(StandardCharsets.UTF_8).length > 72
                || value.codePoints().noneMatch(Character::isLetter)
                || value.codePoints().noneMatch(Character::isDigit)) {
            throw invalid("Mật khẩu cần ít nhất 8 ký tự, có chữ và số, tối đa 72 byte UTF-8.");
        }
        return value;
    }

    static String choice(String value, Set<String> options, String label) {
        if (value == null || !options.contains(value)) {
            throw invalid(label + " không hợp lệ.");
        }
        return value;
    }

    static ApiException invalid(String message) {
        return new ApiException(HttpStatus.BAD_REQUEST, "INVALID_ACCOUNT_INPUT", message);
    }

    static ApiException denied(String message) {
        return new ApiException(HttpStatus.FORBIDDEN, "ACCOUNT_ACCESS_DENIED", message);
    }

    static ApiException missing(String message) {
        return new ApiException(HttpStatus.NOT_FOUND, "ACCOUNT_RESOURCE_NOT_FOUND", message);
    }

    static ApiException conflict(String code, String message) {
        return new ApiException(HttpStatus.CONFLICT, code, message);
    }

    static ApiException unauthorized() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "ACCOUNT_AUTH_REQUIRED", "Cần đăng nhập để tiếp tục.");
    }

    static ApiException invalidLogin() {
        return new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_LOGIN",
                "Thông tin đăng nhập không hợp lệ. Vui lòng kiểm tra hoặc thử lại sau.");
    }
}
