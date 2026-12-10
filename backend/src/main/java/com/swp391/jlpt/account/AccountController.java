package com.swp391.jlpt.account;

import com.swp391.jlpt.account.AccountAccess.Session;
import com.swp391.jlpt.account.AccountAuthentication.Login;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.context.annotation.Profile;
import org.springframework.http.CacheControl;
import org.springframework.http.ContentDisposition;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PatchMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.PutMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Duration;
import java.time.LocalDate;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/v1")
@Profile("platform")
class AccountController {
    record Register(String fullName, String email, String password) {
    }

    record Credentials(String email, String password) {
    }

    record GoogleCredential(String credential) {
    }

    record Email(String email) {
    }

    record PasswordReset(String email, String code, String password) {
    }

    record PasswordChange(String currentPassword, String password) {
    }

    record AvatarPayload(String content) {
    }

    record Staff(String fullName, String email, String password, String role) {
    }

    record AdminAction(String action, String reason) {
    }

    record FeedbackPayload(String description) {
    }

    record FeedbackAction(String status, String note) {
    }

    private final AccountAccess access;
    private final AccountAuthentication authentication;
    private final AccountAdministration administration;
    private final AccountProfile profile;
    private final GoogleIdentity google;

    AccountController(AccountAccess access, AccountAuthentication authentication,
                      AccountAdministration administration, AccountProfile profile, GoogleIdentity google) {
        this.access = access;
        this.authentication = authentication;
        this.administration = administration;
        this.profile = profile;
        this.google = google;
    }

    @GetMapping("/auth/config")
    ResponseEntity<Map<String, Object>> googleConfig(HttpServletRequest request) {
        HttpHeaders headers = privateHeaders();
        Map<String, Object> config = new LinkedHashMap<>();
        String clientId = google.clientId();
        String nonce = clientId.isEmpty() ? null : AccountAccess.randomToken();
        config.put("googleClientId", clientId.isEmpty() ? null : clientId);
        config.put("nonce", nonce);
        if (nonce != null) {
            AccountAccess.cookie(headers, request, GoogleIdentity.NONCE_COOKIE, nonce, Duration.ofMinutes(10));
        }
        return ResponseEntity.ok().headers(headers).body(config);
    }

    @GetMapping("/auth/session")
    ResponseEntity<Object> current(HttpServletRequest request) {
        Session session = access.current(request);
        return ResponseEntity.ok().headers(privateHeaders()).contentType(MediaType.APPLICATION_JSON)
                .body(session == null ? "null" : session);
    }

    @PostMapping("/auth/register")
    ResponseEntity<Session> register(HttpServletRequest request, @RequestBody Register body) {
        return sessionResponse(request, authentication.register(body.fullName(), body.email(), body.password()),
                HttpStatus.CREATED);
    }

    @PostMapping("/auth/login")
    ResponseEntity<Session> login(HttpServletRequest request, @RequestBody Credentials body) {
        return sessionResponse(request, authentication.login(body.email(), body.password()), HttpStatus.OK);
    }

    @PostMapping("/auth/google")
    ResponseEntity<Session> google(HttpServletRequest request, @RequestBody GoogleCredential body) {
        Login login = authentication.google(google.verify(body.credential(),
                AccountAccess.cookieValue(request, GoogleIdentity.NONCE_COOKIE)));
        HttpHeaders headers = privateHeaders();
        AccountAccess.cookie(headers, request, GoogleIdentity.NONCE_COOKIE, "", Duration.ZERO);
        AccountAccess.cookie(headers, request, AccountAccess.COOKIE, login.token(), AccountAccess.SESSION_AGE);
        return ResponseEntity.ok().headers(headers).body(login.session());
    }

    @PostMapping("/auth/logout")
    ResponseEntity<Void> logout(HttpServletRequest request) {
        access.end(request);
        return signedOut(request);
    }

    @PostMapping("/auth/forgot-password")
    ResponseEntity<Void> forgotPassword(@RequestBody Email body) {
        authentication.forgotPassword(body.email());
        return ResponseEntity.accepted().build();
    }

    @PostMapping("/auth/reset-password")
    ResponseEntity<Void> resetPassword(HttpServletRequest request, @RequestBody PasswordReset body) {
        authentication.resetPassword(body.email(), body.code(), body.password());
        return signedOut(request);
    }

    @PatchMapping("/account/password")
    ResponseEntity<Session> changePassword(HttpServletRequest request, @RequestBody PasswordChange body) {
        return sessionResponse(request,
                authentication.changePassword(access.requireSession(request), body.currentPassword(), body.password()),
                HttpStatus.OK);
    }

    @PatchMapping("/account/profile")
    ResponseEntity<Session> profile(HttpServletRequest request, @RequestBody AccountProfile.Settings body) {
        return ResponseEntity.ok().headers(privateHeaders())
                .body(profile.updateSettings(access.require(request).userId(), body));
    }

    @GetMapping("/account/avatar")
    ResponseEntity<byte[]> avatar(HttpServletRequest request) {
        AccountProfile.Avatar image = profile.avatar(access.require(request).userId());
        return ResponseEntity.ok().headers(privateHeaders())
                .header("X-Content-Type-Options", "nosniff")
                .contentType(MediaType.parseMediaType(image.contentType())).body(image.bytes());
    }

    @PutMapping("/account/avatar")
    ResponseEntity<Session> setAvatar(HttpServletRequest request, @RequestBody AvatarPayload body) {
        return ResponseEntity.ok().headers(privateHeaders())
                .body(profile.updateAvatar(access.require(request).userId(), body.content()));
    }

    @DeleteMapping("/account/avatar")
    ResponseEntity<Session> removeAvatar(HttpServletRequest request) {
        return ResponseEntity.ok().headers(privateHeaders())
                .body(profile.removeAvatar(access.require(request).userId()));
    }

    @PostMapping("/account/deletion")
    ResponseEntity<Void> requestDeletion(HttpServletRequest request) {
        administration.requestDeletion(access.require(request));
        return signedOut(request);
    }

    @DeleteMapping("/account/deletion")
    ResponseEntity<Session> cancelDeletion(HttpServletRequest request) {
        return ResponseEntity.ok().headers(privateHeaders())
                .body(administration.cancelDeletion(access.requireSession(request)));
    }

    @GetMapping("/account/export")
    ResponseEntity<Map<String, Object>> export(HttpServletRequest request) {
        HttpHeaders headers = privateHeaders();
        headers.setContentDisposition(ContentDisposition.attachment().filename("komorebi-data.json").build());
        return ResponseEntity.ok().headers(headers).body(profile.exportAccount(access.require(request).userId()));
    }

    @GetMapping("/notifications")
    ResponseEntity<List<Map<String, Object>>> notifications(HttpServletRequest request) {
        return ResponseEntity.ok().headers(privateHeaders()).body(profile.notifications(access.require(request).userId()));
    }

    @PatchMapping("/notifications/{id}/read")
    ResponseEntity<Void> readNotification(HttpServletRequest request, @PathVariable long id) {
        profile.readNotification(access.require(request).userId(), id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/feedback")
    ResponseEntity<List<Map<String, Object>>> listFeedback(HttpServletRequest request) {
        return ResponseEntity.ok().headers(privateHeaders()).body(profile.feedback(access.require(request)));
    }

    @PostMapping("/feedback")
    ResponseEntity<Map<String, Object>> feedback(HttpServletRequest request, @RequestBody FeedbackPayload body) {
        return ResponseEntity.status(HttpStatus.CREATED).headers(privateHeaders())
                .body(profile.addFeedback(access.require(request).userId(), body.description()));
    }

    @PatchMapping("/feedback/{id}")
    ResponseEntity<Map<String, Object>> resolveFeedback(HttpServletRequest request, @PathVariable long id,
                                                         @RequestBody FeedbackAction body) {
        return ResponseEntity.ok().headers(privateHeaders())
                .body(profile.handleFeedback(access.require(request), id, body.status(), body.note()));
    }

    @GetMapping("/admin/accounts")
    ResponseEntity<List<Map<String, Object>>> users(HttpServletRequest request,
                                                    @RequestParam(required = false) String q,
                                                    @RequestParam(required = false) String role,
                                                    @RequestParam(required = false) String status) {
        return ResponseEntity.ok().headers(privateHeaders()).body(administration.users(access.require(request), q, role, status));
    }

    @PostMapping("/admin/accounts")
    ResponseEntity<Map<String, Object>> addUser(HttpServletRequest request, @RequestBody Staff body) {
        return ResponseEntity.status(HttpStatus.CREATED).headers(privateHeaders()).body(administration.addStaff(
                access.require(request), body.fullName(), body.email(), body.password(), body.role()));
    }

    @PatchMapping("/admin/accounts/{id}")
    ResponseEntity<Map<String, Object>> actOnUser(HttpServletRequest request, @PathVariable long id,
                                                  @RequestBody AdminAction body) {
        return ResponseEntity.ok().headers(privateHeaders())
                .body(administration.changeStatus(access.require(request), id, body.action(), body.reason()));
    }

    @GetMapping("/admin/audit")
    ResponseEntity<List<Map<String, Object>>> audit(HttpServletRequest request,
                                                   @RequestParam(required = false) Long actorId,
                                                   @RequestParam(required = false) String action,
                                                   @RequestParam(required = false) LocalDate from,
                                                   @RequestParam(required = false) LocalDate to) {
        return ResponseEntity.ok().headers(privateHeaders())
                .body(administration.audits(access.require(request), actorId, action, from, to));
    }

    @GetMapping("/admin/dashboard")
    ResponseEntity<Map<String, Object>> dashboard(HttpServletRequest request) {
        return ResponseEntity.ok().headers(privateHeaders()).body(administration.dashboard(access.require(request)));
    }

    private ResponseEntity<Session> sessionResponse(HttpServletRequest request, Login result, HttpStatus status) {
        HttpHeaders headers = privateHeaders();
        AccountAccess.cookie(headers, request, AccountAccess.COOKIE, result.token(), AccountAccess.SESSION_AGE);
        return ResponseEntity.status(status).headers(headers).body(result.session());
    }

    private static ResponseEntity<Void> signedOut(HttpServletRequest request) {
        HttpHeaders headers = privateHeaders();
        AccountAccess.cookie(headers, request, AccountAccess.COOKIE, "", Duration.ZERO);
        return ResponseEntity.noContent().headers(headers).build();
    }

    private static HttpHeaders privateHeaders() {
        HttpHeaders headers = new HttpHeaders();
        headers.setCacheControl(CacheControl.noStore());
        return headers;
    }
}
