BEGIN;
CREATE FUNCTION student_records.admin_enrolment_status(p_issuer text,p_subject text,p_id uuid,p_expected text,p_next text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='administrator') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF NOT COALESCE((p_expected='pending' AND p_next IN ('active','withdrawn')) OR (p_expected='active' AND p_next IN ('suspended','completed','withdrawn')) OR (p_expected='suspended' AND p_next IN ('active','withdrawn')),false) THEN RAISE EXCEPTION 'Invalid transition' USING ERRCODE='22023'; END IF;
 UPDATE student_records.enrolments SET status=p_next WHERE id=p_id AND status=p_expected;
 RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION student_records.admin_enrolment_status(text,text,uuid,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION student_records.admin_enrolment_status(text,text,uuid,text,text) TO prolearn_enrolment_writer;
COMMIT;
