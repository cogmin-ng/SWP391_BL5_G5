package com.swp391.jlpt.curriculum;

import com.swp391.jlpt.account.AccountAccess;
import com.swp391.jlpt.platform.ApiException;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.context.annotation.Profile;
import org.springframework.http.HttpStatus;
import org.springframework.jdbc.core.namedparam.NamedParameterJdbcTemplate;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

import static com.swp391.jlpt.curriculum.CurriculumValues.*;

@RestController
@Profile("platform")
@RequestMapping("/api/v1/curriculum")
class CurriculumController {
    private final NamedParameterJdbcTemplate db;
    private final AccountAccess accounts;
    private final DictionaryService dictionary;
    private final AuthoringService authoring;
    private final ExamService exams;

    CurriculumController(NamedParameterJdbcTemplate db, AccountAccess accounts, DictionaryService dictionary,
                         AuthoringService authoring, ExamService exams) {
        this.db = db;
        this.accounts = accounts;
        this.dictionary = dictionary;
        this.authoring = authoring;
        this.exams = exams;
    }

    @GetMapping("/topics")
    List<Map<String, Object>> topics(@RequestParam(required = false) String levelCode, HttpServletRequest request) {
        return dictionary.topics(levelCode, optionalLearner(request));
    }

    @PostMapping("/topics")
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Object> createTopic(@RequestBody Map<String, Object> body, HttpServletRequest request) {
        editor(request);
        return dictionary.topic(null, body);
    }

    @PutMapping("/topics/{id}")
    Map<String, Object> updateTopic(@PathVariable long id, @RequestBody Map<String, Object> body, HttpServletRequest request) {
        editor(request);
        return dictionary.topic(id, body);
    }

    @GetMapping("/items")
    List<Map<String, Object>> items(@RequestParam(required = false) String q, @RequestParam(required = false) String type,
                                    @RequestParam(required = false) String levelCode, @RequestParam(required = false) Long topicId,
                                    HttpServletRequest request) {
        return dictionary.items(q, type, levelCode, topicId, optionalLearner(request));
    }

    @GetMapping("/items/{id}")
    Map<String, Object> item(@PathVariable long id, HttpServletRequest request) {
        return dictionary.item(id, optionalLearner(request));
    }

    @PutMapping("/items/{id}")
    Map<String, Object> editItem(@PathVariable long id, @RequestBody Map<String, Object> body, HttpServletRequest request) {
        return dictionary.edit(id, body, editor(request));
    }

    @GetMapping("/items/{id}/history")
    List<Map<String, Object>> itemHistory(@PathVariable long id, HttpServletRequest request) {
        editor(request);
        return dictionary.history(id);
    }

    @PostMapping("/imports")
    Map<String, Object> imports(@RequestBody Map<String, Object> body, HttpServletRequest request) {
        return dictionary.importItems(body, editor(request));
    }

    @GetMapping("/resources")
    List<Map<String, Object>> resources(@RequestParam(required = false) String levelCode, HttpServletRequest request) {
        accounts.require(request);
        return dictionary.resources(levelCode);
    }

    @PostMapping("/resources")
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Object> createResource(@RequestBody Map<String, Object> body, HttpServletRequest request) {
        return dictionary.resource(body, editor(request));
    }

    @DeleteMapping("/resources/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteResource(@PathVariable long id, HttpServletRequest request) {
        editor(request);
        dictionary.deleteResource(id);
    }

    @PostMapping("/reports")
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Object> report(@RequestBody Map<String, Object> body, HttpServletRequest request) {
        long learner = learner(request);
        String type = choice(body, "target", "ITEM", "QUESTION", "EXAM");
        long id = id(body, "targetId", true);
        var args = params("id", id, "learner", learner, "description", text(body, "description", 1000, true),
                "item", type.equals("ITEM") ? id : null, "question", type.equals("QUESTION") ? id : null,
                "exam", type.equals("EXAM") ? id : null);
        String visible = switch (type) {
            case "ITEM" -> """
                    SELECT 1 FROM study_item i WHERE i.item_id=:id AND (i.item_type IN ('KANJI','WORD')
                    OR EXISTS(SELECT 1 FROM grammar_version g WHERE g.item_id=i.item_id AND g.status='PUBLISHED'))
                    """;
            case "QUESTION" -> """
                    SELECT 1 FROM question q WHERE q.question_id=:id AND EXISTS(
                    SELECT 1 FROM exam_question eq JOIN exam e USING(exam_id)
                    LEFT JOIN exam_attempt a ON a.exam_id=e.exam_id AND a.learner_id=:learner
                    WHERE eq.question_id=q.question_id AND (e.status='PUBLISHED' OR a.exam_attempt_id IS NOT NULL))
                    """;
            default -> """
                    SELECT 1 FROM exam e WHERE e.exam_id=:id AND
                    (e.status='PUBLISHED' OR EXISTS(SELECT 1 FROM exam_attempt a WHERE a.exam_id=e.exam_id AND a.learner_id=:learner))
                    """;
        };
        dictionary.row(visible, args, "nội dung có thể báo lỗi");
        return db.queryForList("""
                INSERT INTO content_report(reporter_id,item_id,question_id,exam_id,description)
                VALUES(:learner,:item,:question,:exam,:description) ON CONFLICT DO NOTHING RETURNING *
                """, args).stream().findFirst().orElseThrow(() -> conflict("Bạn đã có báo lỗi đang mở cho nội dung này."));
    }

    private static final String REPORT_FILTER = """
            ((:role='CONTENT_MANAGER' AND i.item_type IN ('KANJI','WORD')) OR
             (:role='ADMIN' AND (i.item_type='GRAMMAR' OR r.question_id IS NOT NULL OR r.exam_id IS NOT NULL)))
            """;

    @GetMapping("/reports")
    List<Map<String, Object>> reports(HttpServletRequest request) {
        var actor = accounts.require(request);
        allow(actor, "ADMIN", "CONTENT_MANAGER");
        return db.queryForList("""
                SELECT r.*,coalesce(i.item_text,e.title,left(q.prompt,100)) target_label,i.item_type,u.full_name
                FROM content_report r LEFT JOIN study_item i USING(item_id) LEFT JOIN exam e USING(exam_id)
                LEFT JOIN question q USING(question_id) JOIN user_account u ON u.user_id=r.reporter_id
                WHERE
                """ + REPORT_FILTER + " ORDER BY (r.status='OPEN') DESC,r.created_at", params("role", actor.role()));
    }

    @PatchMapping("/reports/{id}")
    @Transactional
    Map<String, Object> resolve(@PathVariable long id, @RequestBody Map<String, Object> body, HttpServletRequest request) {
        var actor = accounts.require(request);
        allow(actor, "ADMIN", "CONTENT_MANAGER");
        var args = params("id", id, "role", actor.role(), "actor", actor.userId(),
                "status", choice(body, "status", "RESOLVED", "DISMISSED"), "note", text(body, "note", 1000, true));
        dictionary.row("""
                SELECT r.report_id FROM content_report r LEFT JOIN study_item i USING(item_id)
                WHERE r.report_id=:id AND
                """ + REPORT_FILTER + " FOR UPDATE OF r", args, "báo lỗi thuộc quyền xử lý");
        var report = db.queryForList("""
                UPDATE content_report SET status=:status,handled_by=:actor,handled_at=now(),handler_note=:note
                WHERE report_id=:id AND status='OPEN' RETURNING *
                """, args).stream().findFirst().orElseThrow(() -> conflict("Báo lỗi đã được xử lý."));
        db.update("""
                INSERT INTO notification(recipient_id,event_type,message,link_path)
                VALUES(:learner,'REPORT_HANDLED',left(:message,500),'#account')
                """, params("learner", report.get("reporter_id"), "message", "Báo lỗi của bạn đã được xử lý. " + args.get("note")));
        return report;
    }

    @GetMapping("/grammar")
    List<Map<String, Object>> grammar(@RequestParam(required = false) String levelCode,
                                     @RequestParam(required = false) String filter, HttpServletRequest request) {
        return authoring.grammar(levelCode, filter, learner(request));
    }

    @GetMapping("/grammar/{id}")
    Map<String, Object> lesson(@PathVariable long id, HttpServletRequest request) {
        learner(request);
        return authoring.lesson(id);
    }

    @PostMapping("/grammar/{id}/submissions")
    Map<String, Object> submitGrammar(@PathVariable long id, @RequestBody Map<String, Object> body, HttpServletRequest request) {
        return authoring.submitGrammar(id, body, learner(request));
    }

    @GetMapping("/authoring")
    Map<String, Object> authoring(HttpServletRequest request) {
        editor(request);
        return authoring.authoring();
    }

    @PostMapping("/authoring/{kind:grammar-versions|groups|questions|exams}")
    @ResponseStatus(HttpStatus.CREATED)
    Map<String, Object> createContent(@PathVariable String kind, @RequestBody Map<String, Object> body, HttpServletRequest request) {
        return authoring.save(kind, null, body, editor(request));
    }

    @PutMapping("/authoring/{kind:grammar-versions|groups|questions|exams}/{id}")
    Map<String, Object> updateContent(@PathVariable String kind, @PathVariable long id, @RequestBody Map<String, Object> body,
                                      HttpServletRequest request) {
        return authoring.save(kind, id, body, editor(request));
    }

    @PostMapping("/authoring/{kind:grammar-versions|groups|questions|exams}/{id}/clone")
    Map<String, Object> cloneContent(@PathVariable String kind, @PathVariable long id, HttpServletRequest request) {
        return authoring.clone(kind, id, editor(request));
    }

    @DeleteMapping("/authoring/{kind:grammar-versions|exams}/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    void deleteContent(@PathVariable String kind, @PathVariable long id, HttpServletRequest request) {
        editor(request);
        authoring.deleteDraft(kind, id);
    }

    @PostMapping("/content/{kind}/{id}/actions")
    Map<String, Object> contentAction(@PathVariable String kind, @PathVariable long id, @RequestBody Map<String, Object> body,
                                      HttpServletRequest request) {
        var actor = accounts.require(request);
        return authoring.transition(kind, id, body, actor.userId(), actor.role());
    }

    @GetMapping("/moderation")
    Map<String, Object> moderation(@RequestParam(required = false) String filter, HttpServletRequest request) {
        allow(accounts.require(request), "ADMIN");
        return authoring.moderation(filter);
    }

    @GetMapping("/exams")
    List<Map<String, Object>> exams(@RequestParam(required = false) String levelCode,
                                   @RequestParam(required = false) String type, HttpServletRequest request) {
        return exams.list(levelCode, type, learner(request));
    }

    @PostMapping("/exams/{id}/attempts")
    Map<String, Object> start(@PathVariable long id, @RequestBody Map<String, Object> body, HttpServletRequest request) {
        return exams.start(id, body, learner(request));
    }

    @GetMapping("/attempts")
    List<Map<String, Object>> attempts(HttpServletRequest request) {
        return exams.history(learner(request));
    }

    @GetMapping("/attempts/{id}")
    Map<String, Object> attempt(@PathVariable long id, HttpServletRequest request) {
        return exams.attempt(id, learner(request));
    }

    @PutMapping("/attempts/{id}/answers")
    Map<String, Object> saveAnswer(@PathVariable long id, @RequestBody Map<String, Object> body, HttpServletRequest request) {
        return exams.saveAnswer(id, body, learner(request));
    }

    @PostMapping("/attempts/{id}/actions")
    Map<String, Object> advance(@PathVariable long id, @RequestBody Map<String, Object> body, HttpServletRequest request) {
        return exams.action(id, body, learner(request));
    }

    private long optionalLearner(HttpServletRequest request) {
        var actor = accounts.optional(request);
        return actor != null && "LEARNER".equals(actor.role()) ? actor.userId() : 0;
    }

    private long learner(HttpServletRequest request) {
        return allow(accounts.require(request), "LEARNER");
    }

    private long editor(HttpServletRequest request) {
        return allow(accounts.require(request), "CONTENT_MANAGER");
    }

    private long allow(AccountAccess.Actor actor, String... roles) {
        if (!List.of(roles).contains(actor.role())) {
            throw new ApiException(HttpStatus.FORBIDDEN, "CURRICULUM_FORBIDDEN", "Vai trò hiện tại không truy cập được phân hệ này.");
        }
        return actor.userId();
    }
}
