BEGIN;
CREATE FUNCTION student_records.admin_student_directory(p_issuer text,p_subject text,p_after text DEFAULT '')
RETURNS TABLE(student_number text,enrolment_count bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='administrator') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 RETURN QUERY SELECT s.student_number::text,count(e.id) FROM student_records.students s LEFT JOIN student_records.enrolments e ON e.student_id=s.id WHERE s.student_number>p_after GROUP BY s.id,s.student_number ORDER BY s.student_number LIMIT 50;
END;
$$;
REVOKE ALL ON FUNCTION student_records.admin_student_directory(text,text,text) FROM PUBLIC;
CREATE ROLE prolearn_admin_reader NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT USAGE ON SCHEMA student_records TO prolearn_admin_reader;
GRANT EXECUTE ON FUNCTION student_records.admin_student_directory(text,text,text) TO prolearn_admin_reader;
COMMIT;
