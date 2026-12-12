-- Trusted backend only. Issuer and subject must originate from verified authentication.
BEGIN;
CREATE FUNCTION student_records.resolve_self_profile(p_issuer text, p_subject text)
RETURNS TABLE(student_number text, programme_id bigint, enrolment_status text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog
AS $$
 SELECT s.student_number, e.programme_id, e.status
 FROM identity.principals p
 JOIN student_records.students s ON s.principal_id = p.id
 LEFT JOIN student_records.enrolments e ON e.student_id = s.id
 WHERE p.issuer = p_issuer AND p.subject = p_subject AND p.active
 AND EXISTS (SELECT 1 FROM identity.role_assignments r
             WHERE r.principal_id = p.id AND r.role = 'student')
 ORDER BY e.created_at DESC, e.id
$$;
REVOKE ALL ON FUNCTION student_records.resolve_self_profile(text,text) FROM PUBLIC;
GRANT USAGE ON SCHEMA student_records TO prolearn_identity_resolver;
GRANT EXECUTE ON FUNCTION student_records.resolve_self_profile(text,text) TO prolearn_identity_resolver;
COMMIT;
