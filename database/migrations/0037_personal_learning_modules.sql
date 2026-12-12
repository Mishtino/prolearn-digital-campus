BEGIN;
CREATE ROLE prolearn_learning_reader NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT USAGE ON SCHEMA learning TO prolearn_learning_reader;
CREATE FUNCTION learning.resolve_my_modules(p_issuer text,p_subject text,p_role text)
RETURNS TABLE(class_id uuid,module_id bigint,code text,title text,credits integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT DISTINCT c.id,m.id,m.code,m.title,m.credits
 FROM identity.principals p
 JOIN identity.role_assignments ra ON ra.principal_id=p.id AND ra.role=p_role
 JOIN learning.class_modules cm ON true
 JOIN teaching.classes c ON c.id=cm.class_id
 JOIN learning.modules m ON m.id=cm.module_id AND m.programme_id=c.programme_id
 WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject
 AND ((p_role='lecturer' AND EXISTS(SELECT 1 FROM teaching.assignments a WHERE a.class_id=c.id AND a.lecturer_id=p.id))
 OR (p_role='student' AND EXISTS(SELECT 1 FROM student_records.students s JOIN student_records.enrolments e ON e.student_id=s.id JOIN teaching.roster r ON r.enrolment_id=e.id WHERE s.principal_id=p.id AND e.status='active' AND e.programme_id=c.programme_id AND r.class_id=c.id)))
 ORDER BY m.code,c.id;
$$;
REVOKE ALL ON FUNCTION learning.resolve_my_modules(text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION learning.resolve_my_modules(text,text,text) TO prolearn_learning_reader;
COMMIT;
