BEGIN;
CREATE ROLE prolearn_learning_analytics NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT USAGE ON SCHEMA learning TO prolearn_learning_analytics;
CREATE FUNCTION learning.class_unit_progress(p_issuer text,p_subject text,p_class uuid,p_module bigint)
RETURNS TABLE(student_number text,completed integer,total integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM learning.resolve_my_modules(p_issuer,p_subject,'lecturer') m WHERE m.class_id=p_class AND m.module_id=p_module) THEN
  RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501';
 END IF;
 RETURN QUERY
 WITH visible_units AS (
  SELECT u.id FROM learning.units u WHERE u.module_id=p_module AND u.published AND (u.class_id IS NULL OR u.class_id=p_class)
 ), eligible AS (
  SELECT DISTINCT s.principal_id,s.student_number
  FROM teaching.roster r
  JOIN teaching.classes cl ON cl.id=r.class_id
  JOIN student_records.enrolments e ON e.id=r.enrolment_id AND e.status='active' AND e.programme_id=cl.programme_id
  JOIN student_records.students s ON s.id=e.student_id
  JOIN identity.principals p ON p.id=s.principal_id AND p.active
  WHERE r.class_id=p_class AND EXISTS(SELECT 1 FROM identity.role_assignments ra WHERE ra.principal_id=p.id AND ra.role='student')
 ), totals AS (SELECT count(*)::integer AS n FROM visible_units)
 SELECT s.student_number, count(v.id)::integer,t.n
 FROM eligible s CROSS JOIN totals t
 LEFT JOIN learning.unit_completion c ON c.principal_id=s.principal_id AND c.class_id=p_class AND c.module_id=p_module
 LEFT JOIN visible_units v ON v.id=c.unit_id
 GROUP BY s.student_number,t.n ORDER BY s.student_number;
END;
$$;
REVOKE ALL ON FUNCTION learning.class_unit_progress(text,text,uuid,bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION learning.class_unit_progress(text,text,uuid,bigint) TO prolearn_learning_analytics;
COMMIT;
