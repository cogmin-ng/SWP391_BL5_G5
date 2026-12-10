package com.swp391.jlpt.account;

import com.swp391.jlpt.platform.ApiException;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpHeaders;
import org.springframework.mock.web.MockHttpServletRequest;

import java.time.Duration;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;

class AccountInputsTests {
    @Test
    void emailMatchesCaseInsensitivelyAndRejectsInvalidAddresses() {
        assertEquals("komorebi@example.test", AccountInputs.email(" Komorebi@Example.Test "));
        assertThrows(ApiException.class, () -> AccountInputs.email("someone@localhost"));
    }

    @Test
    void passwordRequiresLettersNumbersAndFitsBcryptUtf8Limit() {
        assertEquals("komorebi2", AccountInputs.password("komorebi2"));
        assertThrows(ApiException.class, () -> AccountInputs.password("onlyletters"));
        assertThrows(ApiException.class, () -> AccountInputs.password("a1"));
        assertThrows(ApiException.class, () -> AccountInputs.password("あ".repeat(25) + "7"));
    }

    @Test
    void cookieDoesNotExposeTokenToScriptsAndHonorsSecureRequests() {
        var request = new MockHttpServletRequest();
        request.setSecure(true);
        var headers = new HttpHeaders();
        AccountAccess.cookie(headers, request, AccountAccess.COOKIE, "test-value", Duration.ofMinutes(15));
        String cookie = headers.getFirst(HttpHeaders.SET_COOKIE);
        assertTrue(cookie.contains("HttpOnly"));
        assertTrue(cookie.contains("Secure"));
        assertTrue(cookie.contains("SameSite=Strict"));
        assertTrue(cookie.contains("Max-Age=900"));
    }
}
