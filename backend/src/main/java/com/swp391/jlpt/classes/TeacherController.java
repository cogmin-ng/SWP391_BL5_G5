package com.swp391.jlpt.classes;

import static com.swp391.jlpt.classes.ClassRules.conflict;
import static com.swp391.jlpt.classes.ClassRules.forbidden;
import static com.swp391.jlpt.classes.ClassRules.invalid;
import static com.swp391.jlpt.classes.ClassRules.notFound;
import static com.swp391.jlpt.classes.ClassRules.optional;
import static com.swp391.jlpt.classes.ClassRules.params;
import static com.swp391.jlpt.classes.ClassRules.required;

import com.swp391.jlpt.account.AccountAccess;
import jakarta.servlet.http.HttpServletRequest;
import java.util.List;
import java.util.Map;
import java.util.Set;
import org.springframework.context.annotation.Profile;
import org.springframework.dao.DuplicateKeyException;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

@Profile("platform")
@RestController
class TeacherController {
    private static final Set<String> APPLICATION_STATUSES = Set.of("PENDING", "APPROVED", "REJECTED", "WITHDRAWN", "SUSPENDED");
    private final AccountAccess accounts;
    private final ClassroomAccess classrooms;
    private final NamedParameterJdbcTemplate jdbc;

    TeacherController(AccountAccess accounts, ClassroomAccess classrooms, NamedParameterJdbcTemplate jdbc) {
        this.accounts = accounts;
        this.classrooms = classrooms;
        this.jdbc = jdbc;
    }

    @GetMapping("/api/v1/teachers")
    List<Map<String, Object>> directory(@RequestParam(required = false) String region,
            @RequestParam(required = false) String specialty) {
        return jdbc.queryForList("""
            SELECT teacher_id, full_name, specialty, region, experience, certificate, contact_channel FROM v_teacher
            WHERE strpos(lower(region), lower(:region)) > 0 AND strpos(lower(specialty), lower(:specialty)) > 0
            ORDER BY full_name, teacher_id LIMIT 100
            """, params("region", region == null ? "" : region.strip(), "specialty", specialty == null ? "" : specialty.strip()));
    }

    @GetMapping("/api/v1/teachers/{teacherId}")
    Map<String, Object> teacherProfile(@PathVariable long teacherId) {
        return jdbc.queryForList("""
            SELECT teacher_id, full_name, specialty, region, experience, certificate, contact_channel FROM v_teacher
            WHERE teacher_id = :teacher
            """, params("teacher", teacherId)).stream().findFirst()
            .orElseThrow(() -> notFound("Không tìm thấy hồ sơ giáo viên công khai."));
    }

    @GetMapping("/api/v1/teacher-applications")
    List<Map<String, Object>> applications(HttpServletRequest request, @RequestParam(required = false) String status) {
        var actor = accounts.require(request);
        boolean admin = "ADMIN".equals(actor.role());
        if (!admin) {
            classrooms.learner(actor);
        }
        if (status != null && !APPLICATION_STATUSES.contains(status)) {
            throw invalid("Trạng thái đơn không hợp lệ.");
        }
        return jdbc.queryForList("""
            SELECT a.*, u.full_name, previous.reason AS previous_rejection_reason
            FROM teacher_application a JOIN user_account u ON u.user_id = a.applicant_id
            LEFT JOIN LATERAL (
                SELECT decision_reason AS reason FROM teacher_application older
                WHERE older.applicant_id = a.applicant_id AND older.application_id < a.application_id
                    AND older.status = 'REJECTED'
                ORDER BY older.application_id DESC LIMIT 1
            ) previous ON true
            WHERE (:admin OR a.applicant_id = :actor) AND (CAST(:status AS TEXT) IS NULL OR a.status = :status)
            ORDER BY a.submitted_at DESC, a.application_id DESC LIMIT 150
            """, params("admin", admin, "actor", actor.userId(), "status", status));
    }

    @PostMapping("/api/v1/teacher-applications")
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    Map<String, Object> submit(HttpServletRequest request, @RequestBody ApplicationInput input) {
        var actor = accounts.require(request);
        classrooms.learner(actor);
        if (!"ACTIVE".equals(classrooms.lockUser(actor.userId()))) {
            throw forbidden("Chỉ người học có tài khoản hoạt động được nộp đơn.");
        }
        try {
            return jdbc.queryForMap("""
                INSERT INTO teacher_application (applicant_id, experience, certificate, specialty, region, contact_channel,
                    is_experience_public, is_certificate_public, is_contact_public)
                VALUES (:actor, :experience, :certificate, :specialty, :region, :contact, :expPublic, :certPublic, :contactPublic)
                RETURNING *
                """, params("actor", actor.userId(), "experience", required(input.experience(), 2000, "kinh nghiệm"),
                    "certificate", optional(input.certificate(), 200, "Chứng chỉ"),
                    "specialty", required(input.specialty(), 200, "chuyên môn"), "region", required(input.region(), 100, "khu vực"),
                    "contact", required(input.contactChannel(), 300, "kênh liên hệ"), "expPublic", Boolean.TRUE.equals(input.experiencePublic()),
                    "certPublic", Boolean.TRUE.equals(input.certificatePublic()), "contactPublic", Boolean.TRUE.equals(input.contactPublic())));
        } catch (DuplicateKeyException duplicate) {
            throw conflict("Bạn đã có đơn đang chờ hoặc hồ sơ giáo viên.");
        }
    }

    @PatchMapping("/api/v1/teacher-applications/{applicationId}")
    @Transactional
    Map<String, Object> decide(HttpServletRequest request, @PathVariable long applicationId, @RequestBody TeacherDecision input) {
        var actor = accounts.require(request);
        String action = required(input.action(), 10, "thao tác");
        boolean withdrawal = "WITHDRAW".equals(action);
        if (withdrawal) {
            classrooms.learner(actor);
        } else if (!"ADMIN".equals(actor.role())) {
            throw forbidden("Thao tác cần quyền quản trị.");
        }
        long applicant = jdbc.queryForList("""
            SELECT applicant_id FROM teacher_application
            WHERE application_id = :id AND (NOT :withdrawal OR applicant_id = :actor)
            """, params("id", applicationId, "withdrawal", withdrawal, "actor", actor.userId()), Long.class).stream().findFirst()
            .orElseThrow(() -> notFound("Không tìm thấy đơn giáo viên."));
        String applicantStatus = classrooms.lockUser(applicant);
        String current = jdbc.queryForObject("SELECT status FROM teacher_application WHERE application_id = :id FOR UPDATE",
            params("id", applicationId), String.class);
        if (withdrawal) {
            requireState("PENDING", current);
            return jdbc.queryForMap("""
                UPDATE teacher_application SET status = 'WITHDRAWN' WHERE application_id = :id RETURNING *
                """, params("id", applicationId));
        }
        Decision decision = switch (action) {
            case "APPROVE" -> new Decision("PENDING", "APPROVED", "APPLICATION_APPROVED", "Đơn giáo viên của bạn đã được duyệt.");
            case "REJECT" -> new Decision("PENDING", "REJECTED", "APPLICATION_REJECTED", "Đơn giáo viên của bạn đã bị từ chối.");
            case "SUSPEND" -> new Decision("APPROVED", "SUSPENDED", "TEACHER_SUSPENDED", "Quyền giáo viên của bạn đã bị tạm ngưng.");
            case "RESTORE" -> new Decision("SUSPENDED", "APPROVED", "TEACHER_RESTORED", "Quyền giáo viên của bạn đã được khôi phục.");
            default -> throw invalid("Thao tác với đơn giáo viên không hợp lệ.");
        };
        requireState(decision.from(), current);
        if ("APPROVED".equals(decision.to()) && !"ACTIVE".equals(applicantStatus)) {
            throw conflict("Tài khoản người nộp chưa hoạt động.");
        }
        String reason = "REJECT".equals(action) || "SUSPEND".equals(action)
            ? required(input.reason(), 1000, "lý do") : optional(input.reason(), 1000, "Lý do");
        String decisionReason = "REJECT".equals(action) || "SUSPEND".equals(action) ? reason : null;
        var changed = jdbc.queryForMap("""
            UPDATE teacher_application SET status = :newStatus, decided_by = :actor, decided_at = now(), decision_reason = :reason
            WHERE application_id = :id RETURNING *
            """, params("newStatus", decision.to(), "actor", actor.userId(), "reason", decisionReason, "id", applicationId));
        if ("SUSPEND".equals(action)) {
            classrooms.archiveOwnedBy(applicant);
        }
        jdbc.update("""
            INSERT INTO audit_log (actor_id, action, target_application_id, reason) VALUES (:actor, :action, :id, :reason)
            """, params("actor", actor.userId(), "action", action, "id", applicationId, "reason", reason));
        jdbc.update("""
            INSERT INTO notification (recipient_id, event_type, message, link_path) VALUES (:who, :event, :message, '/#teachers')
            """, params("who", applicant, "event", decision.event(), "message", decision.message()));
        return changed;
    }

    private void requireState(String expected, String actual) {
        if (!expected.equals(actual)) {
            throw conflict("Đơn không ở trạng thái cần thiết để thực hiện thao tác này.");
        }
    }

    record ApplicationInput(String experience, String certificate, String specialty, String region, String contactChannel,
        Boolean experiencePublic, Boolean certificatePublic, Boolean contactPublic) {}

    record TeacherDecision(String action, String reason) {}

    private record Decision(String from, String to, String event, String message) {}
}
