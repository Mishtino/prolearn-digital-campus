BEGIN;
CREATE TABLE assessment.grade_corrections (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 assignment_id bigint NOT NULL, principal_id uuid NOT NULL,
 original_revision integer NOT NULL, original_points integer NOT NULL, original_feedback text NOT NULL,
 proposed_points integer NOT NULL CHECK(proposed_points>=0), proposed_feedback text NOT NULL CHECK(length(proposed_feedback)<=20000),
 reason text NOT NULL CHECK(length(trim(reason)) BETWEEN 1 AND 2000),
 requested_by uuid NOT NULL REFERENCES identity.principals(id), requested_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved','rejected')),
 reviewed_by uuid REFERENCES identity.principals(id), reviewed_at timestamptz, review_reason text,
 FOREIGN KEY(assignment_id,principal_id) REFERENCES assessment.assignment_grades(assignment_id,principal_id)
);
CREATE UNIQUE INDEX one_pending_grade_correction ON assessment.grade_corrections(assignment_id,principal_id) WHERE status='pending';
ALTER TABLE assessment.grade_corrections ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON assessment.grade_corrections FROM PUBLIC;
CREATE ROLE prolearn_grade_reviewer NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT USAGE ON SCHEMA assessment TO prolearn_grade_reviewer;
CREATE FUNCTION assessment.request_grade_correction(p_issuer text,p_subject text,p_assignment bigint,p_student uuid,p_revision integer,p_points integer,p_feedback text,p_reason text)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE a assessment.assignments%ROWTYPE; g assessment.assignment_grades%ROWTYPE; actor uuid; new_id bigint;
BEGIN
 SELECT * INTO a FROM assessment.assignments WHERE id=p_assignment;
 SELECT p.id INTO actor FROM identity.principals p WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject;
 IF actor IS NULL OR a.id IS NULL OR NOT EXISTS(SELECT 1 FROM learning.resolve_my_modules(p_issuer,p_subject,'lecturer') m WHERE m.class_id=a.class_id AND m.module_id=a.module_id) THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 SELECT * INTO g FROM assessment.assignment_grades WHERE assignment_id=p_assignment AND principal_id=p_student FOR UPDATE;
 IF g.released_at IS NULL OR g.revision IS DISTINCT FROM p_revision THEN RAISE EXCEPTION 'Stale grade' USING ERRCODE='40001'; END IF;
 IF p_points IS NULL OR p_points<0 OR p_points>a.max_points OR p_feedback IS NULL OR length(p_feedback)>20000 OR p_reason IS NULL OR length(trim(p_reason)) NOT BETWEEN 1 AND 2000 OR (p_points=g.points AND p_feedback=g.feedback) THEN RAISE EXCEPTION 'Invalid correction' USING ERRCODE='22023'; END IF;
 INSERT INTO assessment.grade_corrections(assignment_id,principal_id,original_revision,original_points,original_feedback,proposed_points,proposed_feedback,reason,requested_by)
 VALUES(p_assignment,p_student,g.revision,g.points,g.feedback,p_points,p_feedback,trim(p_reason),actor) RETURNING id INTO new_id;
 RETURN new_id;
END;
$$;
CREATE FUNCTION assessment.review_grade_correction(p_issuer text,p_subject text,p_id bigint,p_approve boolean,p_reason text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE actor uuid; c assessment.grade_corrections%ROWTYPE; g assessment.assignment_grades%ROWTYPE; a assessment.assignments%ROWTYPE;
BEGIN
 SELECT p.id INTO actor FROM identity.principals p WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND EXISTS(SELECT 1 FROM identity.role_assignments r WHERE r.principal_id=p.id AND r.role='administrator');
 IF actor IS NULL THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 SELECT * INTO c FROM assessment.grade_corrections WHERE id=p_id;
 IF c.id IS NULL OR c.requested_by=actor THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF p_approve IS NULL OR p_reason IS NULL OR length(trim(p_reason)) NOT BETWEEN 1 AND 2000 THEN RAISE EXCEPTION 'Invalid review' USING ERRCODE='22023'; END IF;
 -- Lock grade first, consistently with request creation.
 SELECT * INTO g FROM assessment.assignment_grades WHERE assignment_id=c.assignment_id AND principal_id=c.principal_id FOR UPDATE;
 SELECT * INTO c FROM assessment.grade_corrections WHERE id=p_id FOR UPDATE;
 IF c.status<>'pending' THEN RAISE EXCEPTION 'Already reviewed' USING ERRCODE='40001'; END IF;
 IF p_approve THEN
  SELECT * INTO a FROM assessment.assignments WHERE id=c.assignment_id;
  IF g.released_at IS NULL OR g.revision<>c.original_revision OR c.proposed_points>a.max_points THEN RAISE EXCEPTION 'Stale grade' USING ERRCODE='40001'; END IF;
  UPDATE assessment.assignment_grades SET points=c.proposed_points,feedback=c.proposed_feedback,revision=revision+1,graded_by=actor,graded_at=clock_timestamp() WHERE assignment_id=c.assignment_id AND principal_id=c.principal_id;
 END IF;
 UPDATE assessment.grade_corrections SET status=CASE WHEN p_approve THEN 'approved' ELSE 'rejected' END,reviewed_by=actor,reviewed_at=clock_timestamp(),review_reason=trim(p_reason) WHERE id=p_id;
 RETURN true;
END;
$$;
CREATE FUNCTION assessment.admin_grade_corrections(p_issuer text,p_subject text)
RETURNS TABLE(correction_id bigint,assignment_title text,student_number text,original_points integer,proposed_points integer,original_feedback text,proposed_feedback text,reason text,status text,requested_at timestamptz,reviewed_at timestamptz,review_reason text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT c.id,a.title,s.student_number,c.original_points,c.proposed_points,c.original_feedback,c.proposed_feedback,c.reason,c.status,c.requested_at,c.reviewed_at,c.review_reason
 FROM assessment.grade_corrections c JOIN assessment.assignments a ON a.id=c.assignment_id JOIN student_records.students s ON s.principal_id=c.principal_id
 WHERE EXISTS(SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='administrator')
 ORDER BY (c.status='pending') DESC,c.requested_at DESC,c.id DESC LIMIT 200;
$$;
REVOKE ALL ON FUNCTION assessment.request_grade_correction(text,text,bigint,uuid,integer,integer,text,text),assessment.review_grade_correction(text,text,bigint,boolean,text),assessment.admin_grade_corrections(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION assessment.request_grade_correction(text,text,bigint,uuid,integer,integer,text,text) TO prolearn_assignment_lecturer;
GRANT EXECUTE ON FUNCTION assessment.review_grade_correction(text,text,bigint,boolean,text),assessment.admin_grade_corrections(text,text) TO prolearn_grade_reviewer;
COMMIT;
