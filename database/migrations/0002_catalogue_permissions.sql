BEGIN;
CREATE ROLE prolearn_catalogue_reader NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
CREATE VIEW academic.public_catalogue WITH (security_barrier=true) AS SELECT p.slug,p.title,s.name AS school,p.qualification_type,p.summary FROM academic.programmes p JOIN academic.schools s ON s.id=p.school_id WHERE p.status='proposed';
GRANT USAGE ON SCHEMA academic TO prolearn_catalogue_reader;
GRANT SELECT ON academic.public_catalogue TO prolearn_catalogue_reader;
COMMIT;
