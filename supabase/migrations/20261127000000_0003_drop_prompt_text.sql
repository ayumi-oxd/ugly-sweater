/*
# Stop storing what visitors type into "Describe your sweater"

`prompt_cache.prompt_text` kept the (normalized) description text "for
debugging". Descriptions must not be stored, so drop the column and every
value already in it. The cache is keyed only by `prompt_hash` (SHA-256 of the
normalized description) and keeps working without the text.
*/

ALTER TABLE prompt_cache DROP COLUMN IF EXISTS prompt_text;
