BEGIN;
CREATE FUNCTION teaching.resolve_class_roster(p_issuer text,p_subject text,p_class uuid)
RETURNS TABLE(enrolment_id uuid,student_number text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT e.id,s.student_number FROM teaching.roster t JOIN student_records.enrolments e ON e.id=t.enrolment_id JOIN student_records.students s ON s.id=e.student_id JOIN teaching.classes c ON c.id=t.class_id
 WHERE t.class_id=p_class AND e.status='active' AND e.programme_id=c.programme_id AND EXISTS(SELECT 1 FROM teaching.assignments a JOIN identity.principals p ON p.id=a.lecturer_id JOIN identity.role_assignments r ON r.principal_id=p.id WHERE a.class_id=p_class AND p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='lecturer') ORDER BY s.student_number
$$;
REVOKE ALL ON FUNCTION teaching.resolve_class_roster(text,text,uuid) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION teaching.resolve_class_roster(text,text,uuid) TO prolearn_lecturer_reader;
COMMIT;
