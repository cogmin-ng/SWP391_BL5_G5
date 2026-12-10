-- Account storage for short sessions, local avatars and general feedback.
CREATE TABLE account_session (
    token_hash CHAR(64) PRIMARY KEY,
    user_id BIGINT NOT NULL REFERENCES user_account ON DELETE CASCADE,
    expires_at TIMESTAMPTZ NOT NULL
);
CREATE INDEX ix_account_session_user ON account_session (user_id);
CREATE INDEX ix_account_session_expiry ON account_session (expires_at);

CREATE TABLE account_avatar (
    user_id BIGINT PRIMARY KEY REFERENCES user_account ON DELETE CASCADE,
    content_type VARCHAR(20) NOT NULL CHECK (content_type IN ('image/jpeg', 'image/png')),
    image_bytes BYTEA NOT NULL CHECK (octet_length(image_bytes) BETWEEN 1 AND 2097152)
);

CREATE TABLE general_feedback (
    feedback_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    reporter_id BIGINT NOT NULL REFERENCES user_account,
    description VARCHAR(1000) NOT NULL CHECK (btrim(description) <> ''),
    status VARCHAR(10) NOT NULL DEFAULT 'OPEN' CHECK (status IN ('OPEN', 'RESOLVED', 'DISMISSED')),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now(),
    handled_by BIGINT REFERENCES user_account,
    handled_at TIMESTAMPTZ,
    handler_note VARCHAR(1000),
    CHECK ((status = 'OPEN') = (handled_by IS NULL)
        AND (handled_by IS NULL) = (handled_at IS NULL)
        AND (handled_at IS NULL) = (handler_note IS NULL))
);
CREATE INDEX ix_general_feedback_open ON general_feedback (created_at) WHERE status = 'OPEN';
