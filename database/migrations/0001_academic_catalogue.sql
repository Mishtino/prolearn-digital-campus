BEGIN;
CREATE SCHEMA academic;
REVOKE ALL ON SCHEMA academic FROM PUBLIC;
CREATE TABLE academic.schools (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), name text NOT NULL CHECK(length(trim(name))>0), created_at timestamptz NOT NULL DEFAULT now());
CREATE TABLE academic.programmes (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, school_id bigint NOT NULL REFERENCES academic.schools(id), slug text NOT NULL UNIQUE CHECK (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'), title text NOT NULL CHECK(length(trim(title))>0), qualification_type text NOT NULL CHECK(qualification_type IN ('Certificate','Diploma','Professional short course','Future development')), summary text NOT NULL, status text NOT NULL DEFAULT 'proposed' CHECK(status IN ('proposed','under_review','approved','retired')), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(school_id,title));
CREATE INDEX programmes_school_idx ON academic.programmes(school_id);
CREATE VIEW academic.proposed_catalogue WITH (security_invoker=true) AS SELECT p.slug,p.title,s.name AS school,p.qualification_type,p.summary,p.status FROM academic.programmes p JOIN academic.schools s ON s.id=p.school_id WHERE p.status='proposed';
REVOKE ALL ON ALL TABLES IN SCHEMA academic FROM PUBLIC;
COMMIT;
