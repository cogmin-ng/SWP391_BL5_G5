-- Các lượt luyện có định danh, thuộc một người học và không lộ câu trả lời trước khi chấm.
CREATE TABLE recognition_quiz (
    quiz_id UUID PRIMARY KEY,
    learner_id BIGINT NOT NULL REFERENCES user_account,
    quiz_mode VARCHAR(20) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL
);

CREATE TABLE recognition_question (
    question_id UUID PRIMARY KEY,
    quiz_id UUID NOT NULL REFERENCES recognition_quiz ON DELETE CASCADE,
    item_id BIGINT NOT NULL REFERENCES study_item,
    position SMALLINT NOT NULL CHECK (position BETWEEN 1 AND 20),
    prompt VARCHAR(300) NOT NULL,
    audio_key VARCHAR(300),
    options TEXT[] NOT NULL CHECK (cardinality(options) = 4),
    correct_option SMALLINT NOT NULL CHECK (correct_option BETWEEN 1 AND 4),
    chosen_option SMALLINT CHECK (chosen_option BETWEEN 1 AND 4),
    UNIQUE (quiz_id, position)
);

CREATE TABLE writing_session (
    session_id UUID PRIMARY KEY,
    learner_id BIGINT NOT NULL REFERENCES user_account,
    item_id BIGINT NOT NULL REFERENCES study_item,
    mode VARCHAR(15) NOT NULL CHECK (mode IN ('TRACE', 'RECALL', 'CHALLENGE', 'LISTEN_WRITE', 'WORD_WRITE')),
    glyph_index SMALLINT NOT NULL DEFAULT 0 CHECK (glyph_index >= 0),
    stroke_index SMALLINT NOT NULL DEFAULT 0 CHECK (stroke_index >= 0),
    error_count SMALLINT NOT NULL DEFAULT 0 CHECK (error_count >= 0),
    current_errors SMALLINT NOT NULL DEFAULT 0 CHECK (current_errors >= 0),
    used_hint BOOLEAN NOT NULL DEFAULT false,
    started_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    expires_at TIMESTAMPTZ NOT NULL,
    finished_at TIMESTAMPTZ
);

CREATE TABLE writing_stroke_result (
    session_id UUID NOT NULL REFERENCES writing_session ON DELETE CASCADE,
    request_id UUID NOT NULL,
    glyph_index SMALLINT NOT NULL,
    stroke_index SMALLINT NOT NULL,
    error_count SMALLINT NOT NULL,
    used_hint BOOLEAN NOT NULL,
    accepted BOOLEAN NOT NULL,
    finished BOOLEAN NOT NULL,
    expired BOOLEAN NOT NULL,
    show_guide BOOLEAN NOT NULL,
    PRIMARY KEY (session_id, request_id)
);

CREATE TABLE learner_badge (
    learner_id BIGINT NOT NULL REFERENCES user_account,
    badge_code TEXT NOT NULL,
    earned_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    PRIMARY KEY (learner_id, badge_code)
);

CREATE TABLE practice_mastered_event (
    practice_attempt_id BIGINT PRIMARY KEY REFERENCES practice_attempt,
    learner_id BIGINT NOT NULL REFERENCES user_account,
    item_id BIGINT NOT NULL REFERENCES study_item,
    mastered_on DATE NOT NULL
);
CREATE INDEX ix_mastered_event_learner_day ON practice_mastered_event (learner_id, mastered_on);
