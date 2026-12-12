BEGIN;
CREATE FUNCTION assessment.publish_assignment(p_issuer text,p_subject text,p_assignment bigint)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE a assessment.assignments%ROWTYPE;
BEGIN
 SELECT * INTO a FROM assessment.assignments WHERE id=p_assignment FOR UPDATE;
 IF a.id IS NULL OR NOT EXISTS(SELECT 1 FROM learning.resolve_my_modules(p_issuer,p_subject,'lecturer') m WHERE m.class_id=a.class_id AND m.module_id=a.module_id) THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF a.due_at<=clock_timestamp() THEN RAISE EXCEPTION 'Deadline passed' USING ERRCODE='22023'; END IF;
 UPDATE assessment.assignments SET published=true WHERE id=a.id;
 RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION assessment.publish_assignment(text,text,bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION assessment.publish_assignment(text,text,bigint) TO prolearn_assignment_lecturer;
COMMIT;
