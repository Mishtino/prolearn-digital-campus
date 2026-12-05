BEGIN;
ALTER TABLE teaching.sessions ADD COLUMN cancelled_at timestamptz, ADD COLUMN cancelled_by uuid REFERENCES identity.principals(id);
CREATE FUNCTION teaching.admin_cancel_session(p_issuer text,p_subject text,p_id uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE actor uuid;
BEGIN
 SELECT p.id INTO actor FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='administrator';
 IF actor IS NULL THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 UPDATE teaching.sessions SET cancelled_at=now(),cancelled_by=actor WHERE id=p_id AND cancelled_at IS NULL AND starts_at>now();
 RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION teaching.admin_cancel_session(text,text,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION teaching.admin_cancel_session(text,text,uuid) TO prolearn_timetable_writer;
COMMIT;
