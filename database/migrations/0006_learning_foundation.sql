BEGIN;
CREATE SCHEMA learning;
REVOKE ALL ON SCHEMA learning FROM PUBLIC;
CREATE TABLE learning.modules (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, programme_id bigint NOT NULL REFERENCES academic.programmes(id), code text NOT NULL CHECK(code ~ '^[A-Z0-9-]{2,24}$'), title text NOT NULL CHECK(length(trim(title))>0), credits integer NOT NULL CHECK(credits BETWEEN 1 AND 120), UNIQUE(programme_id,code), UNIQUE(id,programme_id));
CREATE TABLE learning.units (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, module_id bigint NOT NULL REFERENCES learning.modules(id), position integer NOT NULL CHECK(position>0), title text NOT NULL CHECK(length(trim(title))>0), content text NOT NULL DEFAULT '', published boolean NOT NULL DEFAULT false, UNIQUE(module_id,position));
ALTER TABLE learning.modules ENABLE ROW LEVEL SECURITY;
ALTER TABLE learning.units ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA learning FROM PUBLIC;
COMMIT;
