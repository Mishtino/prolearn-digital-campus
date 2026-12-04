BEGIN;
CREATE TABLE assessment.assignment_grades (
 assignment_id bigint NOT NULL, principal_id uuid NOT NULL,
 points integer NOT NULL CHECK(points>=0), feedback text NOT NULL CHECK(length(feedback)<=20000),
 graded_by uuid NOT NULL REFERENCES identity.principals(id),
 revision integer NOT NULL DEFAULT 1 CHECK(revision>0),
 graded_at timestamptz NOT NULL DEFAULT clock_timestamp(), released_at timestamptz,
 PRIMARY KEY(assignment_id,principal_id),
 FOREIGN KEY(assignment_id,principal_id) REFERENCES assessment.submissions(assignment_id,principal_id)
);
ALTER TABLE assessment.assignment_grades ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON assessment.assignment_grades FROM PUBLIC;
CREATE FUNCTION assessment.marking_queue(p_issuer text,p_subject text,p_assignment bigint)
RETURNS TABLE(student_id uuid,student_number text,answer text,submitted_at timestamptz,points integer,feedback text,revision integer,released_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE a assessment.assignments%ROWTYPE;
BEGIN
 SELECT * INTO a FROM assessment.assignments WHERE id=p_assignment;
 IF a.id IS NULL OR NOT EXISTS(SELECT 1 FROM learning.resolve_my_modules(p_issuer,p_subject,'lecturer') m WHERE m.class_id=a.class_id AND m.module_id=a.module_id) THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 RETURN QUERY SELECT s.principal_id,st.student_number,s.answer,s.submitted_at,g.points,g.feedback,g.revision,g.released_at
 FROM assessment.submissions s JOIN student_records.students st ON st.principal_id=s.principal_id
 LEFT JOIN assessment.assignment_grades g ON g.assignment_id=s.assignment_id AND g.principal_id=s.principal_id
 WHERE s.assignment_id=p_assignment ORDER BY st.student_number;
END;
$$;
CREATE FUNCTION assessment.save_assignment_grade(p_issuer text,p_subject text,p_assignment bigint,p_student uuid,p_points integer,p_feedback text,p_revision integer,p_release boolean)
RETURNS integer LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE a assessment.assignments%ROWTYPE; actor uuid; saved integer;
BEGIN
 SELECT * INTO a FROM assessment.assignments WHERE id=p_assignment FOR SHARE;
 SELECT p.id INTO actor FROM identity.principals p WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject;
 IF a.id IS NULL OR actor IS NULL OR NOT EXISTS(SELECT 1 FROM learning.resolve_my_modules(p_issuer,p_subject,'lecturer') m WHERE m.class_id=a.class_id AND m.module_id=a.module_id) THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF p_points IS NULL OR p_points<0 OR p_points>a.max_points OR p_feedback IS NULL OR length(p_feedback)>20000 OR p_release IS NULL OR (p_release AND clock_timestamp()<a.due_at) THEN RAISE EXCEPTION 'Invalid grade or release before deadline' USING ERRCODE='22023'; END IF;
 IF NOT EXISTS(SELECT 1 FROM assessment.submissions s WHERE s.assignment_id=p_assignment AND s.principal_id=p_student) THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF p_revision IS NULL THEN
  INSERT INTO assessment.assignment_grades(assignment_id,principal_id,points,feedback,graded_by,released_at) VALUES(p_assignment,p_student,p_points,p_feedback,actor,CASE WHEN p_release THEN clock_timestamp() END) ON CONFLICT DO NOTHING RETURNING revision INTO saved;
 ELSE
  UPDATE assessment.assignment_grades g SET points=p_points,feedback=p_feedback,graded_by=actor,graded_at=clock_timestamp(),revision=g.revision+1,released_at=CASE WHEN p_release THEN clock_timestamp() END
  WHERE g.assignment_id=p_assignment AND g.principal_id=p_student AND g.revision=p_revision AND g.released_at IS NULL RETURNING g.revision INTO saved;
 END IF;
 IF saved IS NULL THEN RAISE EXCEPTION 'Grade changed or already released' USING ERRCODE='40001'; END IF;
 RETURN saved;
END;
$$;
CREATE FUNCTION assessment.my_assignment_grades(p_issuer text,p_subject text,p_class uuid,p_module bigint)
RETURNS TABLE(assignment_id bigint,title text,points integer,max_points integer,feedback text,released_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT a.id,a.title,g.points,a.max_points,g.feedback,g.released_at
 FROM assessment.assignment_grades g JOIN assessment.assignments a ON a.id=g.assignment_id
 JOIN identity.principals p ON p.id=g.principal_id AND p.active
 WHERE p.issuer=p_issuer AND p.subject=p_subject AND a.class_id=p_class AND a.module_id=p_module AND a.published AND g.released_at IS NOT NULL
 AND EXISTS(SELECT 1 FROM learning.resolve_my_modules(p_issuer,p_subject,'student') m WHERE m.class_id=p_class AND m.module_id=p_module)
 ORDER BY a.due_at,a.id;
$$;
REVOKE ALL ON FUNCTION assessment.marking_queue(text,text,bigint),assessment.save_assignment_grade(text,text,bigint,uuid,integer,text,integer,boolean),assessment.my_assignment_grades(text,text,uuid,bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION assessment.marking_queue(text,text,bigint),assessment.save_assignment_grade(text,text,bigint,uuid,integer,text,integer,boolean) TO prolearn_assignment_lecturer;
GRANT EXECUTE ON FUNCTION assessment.my_assignment_grades(text,text,uuid,bigint) TO prolearn_assignment_student;
COMMIT;
