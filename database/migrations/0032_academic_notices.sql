BEGIN;
CREATE TABLE teaching.academic_notices (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 title text NOT NULL CHECK (char_length(btrim(title)) BETWEEN 1 AND 120),
 body text NOT NULL CHECK (char_length(btrim(body)) BETWEEN 1 AND 2000),
 category text NOT NULL CHECK (category IN ('Announcement','Academic event','Examination','Deadline')),
 event_date date,
 created_by uuid NOT NULL REFERENCES identity.principals(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 published_by uuid REFERENCES identity.principals(id),
 published_at timestamptz,
 CHECK ((published_by IS NULL) = (published_at IS NULL))
);
ALTER TABLE teaching.academic_notices ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON teaching.academic_notices FROM PUBLIC;
CREATE ROLE prolearn_notice_writer NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT USAGE ON SCHEMA teaching TO prolearn_notice_writer;
CREATE FUNCTION teaching.admin_create_notice(p_issuer text,p_subject text,p_title text,p_body text,p_category text,p_date date)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE actor uuid; notice_id uuid;
BEGIN
 SELECT p.id INTO actor FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='administrator';
 IF actor IS NULL THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 INSERT INTO teaching.academic_notices(title,body,category,event_date,created_by) VALUES(btrim(p_title),btrim(p_body),p_category,p_date,actor) RETURNING id INTO notice_id;
 RETURN notice_id;
END;
$$;
CREATE FUNCTION teaching.admin_publish_notice(p_issuer text,p_subject text,p_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE actor uuid;
BEGIN
 SELECT p.id INTO actor FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='administrator';
 IF actor IS NULL THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 UPDATE teaching.academic_notices SET published_by=actor,published_at=now() WHERE id=p_id AND published_at IS NULL;
 RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION teaching.admin_create_notice(text,text,text,text,text,date), teaching.admin_publish_notice(text,text,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION teaching.admin_create_notice(text,text,text,text,text,date), teaching.admin_publish_notice(text,text,uuid) TO prolearn_notice_writer;
COMMIT;
