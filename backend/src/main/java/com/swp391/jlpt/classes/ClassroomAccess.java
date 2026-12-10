package com.swp391.jlpt.classes;

import static com.swp391.jlpt.classes.ClassRules.conflict;
import static com.swp391.jlpt.classes.ClassRules.forbidden;
import static com.swp391.jlpt.classes.ClassRules.notFound;
import static com.swp391.jlpt.classes.ClassRules.params;

import com.swp391.jlpt.account.AccountAccess.Actor;
import java.util.Map;
import org.springframework.context.annotation.Profile;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.stereotype.Service;

@Profile("platform")
@Service
class ClassroomAccess {
    private final NamedParameterJdbcTemplate jdbc;
    private final AssignmentProgress progress;

    ClassroomAccess(NamedParameterJdbcTemplate jdbc, AssignmentProgress progress) {
        this.jdbc = jdbc;
        this.progress = progress;
    }

    void teacher(Actor actor) {
        if (!actor.teacher()) {
            throw forbidden("Thao tác cần quyền giáo viên.");
        }
    }

    void lockTeacher(Actor actor) {
        teacher(actor);
        if (!"ACTIVE".equals(lockUser(actor.userId()))) {
            throw forbidden("Tài khoản giáo viên hiện không hoạt động.");
        }
        var approved = jdbc.queryForList("""
            SELECT application_id FROM teacher_application
            WHERE applicant_id = :teacher AND status = 'APPROVED' FOR UPDATE
            """, params("teacher", actor.userId()), Long.class);
        if (approved.isEmpty()) {
            throw forbidden("Quyền giáo viên hiện không còn hiệu lực.");
        }
    }

    String lockUser(long userId) {
        return jdbc.queryForList("""
            SELECT status FROM user_account WHERE user_id = :user FOR UPDATE
            """, params("user", userId), String.class).stream().findFirst().orElseThrow(() ->
                notFound("Không tìm thấy tài khoản."));
    }

    void learner(Actor actor) {
        if (!"LEARNER".equals(actor.role())) {
            throw forbidden("Thao tác cần tài khoản người học.");
        }
    }

    Map<String, Object> classroom(long id, boolean lock) {
        return jdbc.queryForList("""
            SELECT classroom_id, teacher_id, class_name, description, join_code, status, created_at, archived_at
            FROM classroom WHERE classroom_id = :classroom
            """ + (lock ? " FOR UPDATE" : ""), params("classroom", id)).stream().findFirst()
            .orElseThrow(() -> notFound("Không tìm thấy lớp học."));
    }

    boolean owner(Map<String, Object> classroom, Actor actor) {
        return ((Number) classroom.get("teacher_id")).longValue() == actor.userId();
    }

    Map<String, Object> owned(long id, Actor actor, boolean lock) {
        if (lock) {
            lockTeacher(actor);
        } else {
            teacher(actor);
        }
        var classroom = classroom(id, lock);
        if (!owner(classroom, actor)) {
            throw notFound("Không tìm thấy lớp học.");
        }
        return classroom;
    }

    void activeMember(long id, Actor actor) {
        learner(actor);
        Long member = jdbc.queryForObject("""
            SELECT count(*) FROM class_member
            WHERE classroom_id = :classroom AND learner_id = :learner AND status = 'ACTIVE'
            """, params("classroom", id, "learner", actor.userId()), Long.class);
        if (member == null || member == 0) {
            throw notFound("Không tìm thấy lớp học.");
        }
    }

    void activeClassroom(Map<String, Object> classroom) {
        if (!"ACTIVE".equals(classroom.get("status"))) {
            throw conflict("Lớp học đã lưu trữ.");
        }
    }

    void archive(long classroomId) {
        progress.reconcile(classroomId, null);
        jdbc.update("""
            UPDATE submission SET status = 'MISSED'
            WHERE classroom_id = :classroom AND status IN ('NOT_STARTED', 'IN_PROGRESS')
            """, params("classroom", classroomId));
        jdbc.update("""
            UPDATE assignment SET status = 'CLOSED', closed_at = now()
            WHERE classroom_id = :classroom AND status = 'OPEN'
            """, params("classroom", classroomId));
        jdbc.update("""
            UPDATE classroom SET status = 'ARCHIVED', archived_at = now()
            WHERE classroom_id = :classroom AND status = 'ACTIVE'
            """, params("classroom", classroomId));
    }

    void archiveOwnedBy(long teacherId) {
        var classroomIds = jdbc.queryForList("""
            SELECT classroom_id FROM classroom WHERE teacher_id = :teacher AND status = 'ACTIVE'
            ORDER BY classroom_id FOR UPDATE
            """, params("teacher", teacherId), Long.class);
        classroomIds.forEach(this::archive);
    }
}
