package com.swp391.jlpt.account;

import com.swp391.jlpt.platform.ApiException;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.security.oauth2.jwt.Jwt;
import org.springframework.security.oauth2.jwt.JwtDecoder;
import org.springframework.security.oauth2.jwt.JwtException;
import org.springframework.security.oauth2.jwt.NimbusJwtDecoder;
import org.springframework.stereotype.Service;

import java.time.Instant;
import java.util.List;
import java.util.Locale;
import java.util.Set;

@Service
@Profile("platform")
class GoogleIdentity {
    record Claims(String sub, String email, String name, boolean authoritative) {
    }

    static final String NONCE_COOKIE = "komorebi_google_nonce";
    private static final Set<String> ISSUERS = Set.of("https://accounts.google.com", "accounts.google.com");
    private final String clientId;
    private final JwtDecoder decoder;

    GoogleIdentity(@Value("${jlpt.auth.google-client-id:}") String clientId) {
        this.clientId = clientId.strip();
        this.decoder = this.clientId.isEmpty() ? null : NimbusJwtDecoder
                .withJwkSetUri("https://www.googleapis.com/oauth2/v3/certs").build();
    }

    String clientId() {
        return clientId;
    }

    Claims verify(String credential, String nonce) {
        if (decoder == null) {
            throw new ApiException(HttpStatus.SERVICE_UNAVAILABLE, "GOOGLE_LOGIN_UNAVAILABLE",
                    "Đăng nhập Google chưa được cấu hình.");
        }
        if (nonce == null || credential == null || credential.isBlank() || credential.length() > 8192) {
            throw AccountInputs.invalidLogin();
        }
        Jwt token;
        try {
            token = decoder.decode(credential);
        } catch (JwtException exception) {
            throw AccountInputs.invalidLogin();
        }
        String issuer = token.getClaimAsString("iss");
        String email = token.getClaimAsString("email");
        String sub = token.getSubject();
        String authorizedParty = token.getClaimAsString("azp");
        List<String> audience = token.getAudience();
        if (issuer == null || !ISSUERS.contains(issuer) || audience == null || !audience.contains(clientId)
                || (authorizedParty != null && !clientId.equals(authorizedParty))
                || token.getExpiresAt() == null || !token.getExpiresAt().isAfter(Instant.now())
                || !nonce.equals(token.getClaimAsString("nonce")) || !Boolean.TRUE.equals(token.getClaim("email_verified"))
                || sub == null || sub.isBlank() || sub.length() > 255 || email == null) {
            throw AccountInputs.invalidLogin();
        }
        String domain = token.getClaimAsString("hd");
        boolean authoritative = email.toLowerCase(Locale.ROOT).endsWith("@gmail.com")
                || (domain != null && !domain.isBlank());
        return new Claims(sub, email, token.getClaimAsString("name"), authoritative);
    }
}
