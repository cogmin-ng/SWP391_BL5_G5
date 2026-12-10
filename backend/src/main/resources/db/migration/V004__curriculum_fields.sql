ALTER TABLE study_item ADD COLUMN mnemonic VARCHAR(300);
ALTER TABLE study_item ADD CONSTRAINT ck_study_item_mnemonic
    CHECK (mnemonic IS NULL OR item_type = 'KANJI');

ALTER TABLE item_change DROP CONSTRAINT ck_item_change_field;
ALTER TABLE item_change ADD CONSTRAINT ck_item_change_field CHECK (field_name IN (
    'MEANING_VI', 'MEANING_EN', 'MEANING_VI_VERIFIED', 'ONYOMI', 'KUNYOMI', 'HAN_VIET', 'READING',
    'FURIGANA', 'LEVEL', 'TOPIC', 'STROKE_COUNT', 'RADICAL', 'PART_OF_SPEECH', 'EXAMPLE', 'MNEMONIC',
    'STROKE_SVG_KEY', 'AUDIO_KEY'));

CREATE TABLE reference_resource (
    resource_id  BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    level_code   VARCHAR(5) NOT NULL CHECK (level_code IN ('N5', 'N4')),
    title        VARCHAR(150) NOT NULL CHECK (btrim(title) <> ''),
    url          VARCHAR(500) NOT NULL CHECK (url LIKE 'https://%'),
    source       VARCHAR(300) NOT NULL CHECK (btrim(source) <> ''),
    created_by   BIGINT NOT NULL REFERENCES user_account (user_id),
    created_at   TIMESTAMPTZ NOT NULL DEFAULT now(),
    UNIQUE (level_code, url)
);
