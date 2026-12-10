CREATE TABLE curriculum_media (
    media_id UUID PRIMARY KEY,
    creator_id BIGINT NOT NULL REFERENCES user_account,
    media_type VARCHAR(30) NOT NULL CHECK (media_type IN ('audio/mpeg', 'image/jpeg', 'image/png')),
    content BYTEA NOT NULL CHECK (
        octet_length(content) BETWEEN 1 AND CASE WHEN media_type = 'audio/mpeg' THEN 5242880 ELSE 2097152 END
    ),
    created_at TIMESTAMPTZ NOT NULL DEFAULT now()
);
