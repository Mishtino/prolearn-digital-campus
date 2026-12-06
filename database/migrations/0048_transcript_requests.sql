BEGIN;
CREATE TABLE assessment.transcript_requests(
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 student_id uuid NOT NULL REFERENCES student_records.students(id),
 enrolment_id uuid NOT NULL REFERENCES student_records.enrolments(id),
 purpose text NOT NULL CHECK(length(trim(purpose)) BETWEEN 3 AND 500),
 status text NOT NULL DEFAULT 'pending' CHECK(status IN ('pending','approved_for_preparation','rejected')),
 requested_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 reviewed_by uuid REFERENCES identity.principals(id),
 reviewed_at timestamptz,
 review_reason text,
 CHECK((status='pending' AND reviewed_by IS NULL AND reviewed_at IS NULL) OR (status<>'pending' AND reviewed_by IS NOT NULL AND reviewed_at IS NOT NULL))
);
CREATE UNIQUE INDEX one_pending_transcript_request ON assessment.transcript_requests(enrolment_id) WHERE status='pending';
ALTER TABLE assessment.transcript_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON assessment.transcript_requests FROM PUBLIC;
CREATE FUNCTION assessment.request_transcript(p_issuer text,p_subject text,p_enrolment uuid,p_purpose text)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE sid uuid; rid bigint;
BEGIN
 SELECT s.id INTO sid FROM identity.principals p JOIN student_records.students s ON s.principal_id=p.id
 JOIN student_records.enrolments e ON e.student_id=s.id AND e.id=p_enrolment AND e.status IN ('active','completed')
 WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND EXISTS(SELECT 1 FROM identity.role_assignments r WHERE r.principal_id=p.id AND r.role='student');
 IF sid IS NULL THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF p_purpose IS NULL OR length(trim(p_purpose)) NOT BETWEEN 3 AND 500 THEN RAISE EXCEPTION 'Invalid purpose' USING ERRCODE='22023'; END IF;
 INSERT INTO assessment.transcript_requests(student_id,enrolment_id,purpose) VALUES(sid,p_enrolment,trim(p_purpose)) RETURNING id INTO rid;
 RETURN rid;
END;
$$;
CREATE FUNCTION assessment.my_transcript_requests(p_issuer text,p_subject text)
RETURNS TABLE(request_id bigint,programme_title text,status text,purpose text,requested_at timestamptz,reviewed_at timestamptz,review_reason text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT t.id,p.title,t.status,t.purpose,t.requested_at,t.reviewed_at,t.review_reason
 FROM assessment.transcript_requests t JOIN student_records.students s ON s.id=t.student_id
 JOIN identity.principals i ON i.id=s.principal_id AND i.active AND i.issuer=p_issuer AND i.subject=p_subject
 JOIN student_records.enrolments e ON e.id=t.enrolment_id JOIN academic.programmes p ON p.id=e.programme_id
 ORDER BY t.requested_at DESC,t.id DESC LIMIT 50;
$$;
CREATE FUNCTION assessment.review_transcript_request(p_issuer text,p_subject text,p_id bigint,p_approve boolean,p_reason text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE actor uuid; t assessment.transcript_requests%ROWTYPE;
BEGIN
 SELECT p.id INTO actor FROM identity.principals p WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND EXISTS(SELECT 1 FROM identity.role_assignments r WHERE r.principal_id=p.id AND r.role='administrator');
 IF actor IS NULL THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF p_approve IS NULL OR p_reason IS NULL OR length(trim(p_reason)) NOT BETWEEN 1 AND 2000 THEN RAISE EXCEPTION 'Invalid review' USING ERRCODE='22023'; END IF;
 SELECT * INTO t FROM assessment.transcript_requests WHERE id=p_id FOR UPDATE;
 IF t.id IS NULL OR t.status<>'pending' THEN RAISE EXCEPTION 'Already reviewed or unavailable' USING ERRCODE='40001'; END IF;
 UPDATE assessment.transcript_requests SET status=CASE WHEN p_approve THEN 'approved_for_preparation' ELSE 'rejected' END,reviewed_by=actor,reviewed_at=clock_timestamp(),review_reason=trim(p_reason) WHERE id=p_id;
 RETURN true;
END;
$$;
CREATE FUNCTION assessment.admin_transcript_requests(p_issuer text,p_subject text)
RETURNS TABLE(request_id bigint,student_number text,programme_title text,purpose text,status text,requested_at timestamptz,reviewed_at timestamptz,review_reason text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT t.id,s.student_number,p.title,t.purpose,t.status,t.requested_at,t.reviewed_at,t.review_reason
 FROM assessment.transcript_requests t JOIN student_records.students s ON s.id=t.student_id
 JOIN student_records.enrolments e ON e.id=t.enrolment_id JOIN academic.programmes p ON p.id=e.programme_id
 WHERE EXISTS(SELECT 1 FROM identity.principals i JOIN identity.role_assignments r ON r.principal_id=i.id WHERE i.active AND i.issuer=p_issuer AND i.subject=p_subject AND r.role='administrator')
 ORDER BY (t.status='pending') DESC,t.requested_at DESC LIMIT 200;
$$;
REVOKE ALL ON FUNCTION assessment.request_transcript(text,text,uuid,text),assessment.my_transcript_requests(text,text),assessment.review_transcript_request(text,text,bigint,boolean,text),assessment.admin_transcript_requests(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION assessment.request_transcript(text,text,uuid,text),assessment.my_transcript_requests(text,text) TO prolearn_assignment_student;
GRANT EXECUTE ON FUNCTION assessment.review_transcript_request(text,text,bigint,boolean,text),assessment.admin_transcript_requests(text,text) TO prolearn_grade_reviewer;

CREATE FUNCTION assessment.my_transcript_eligibility(p_issuer text,p_subject text)
RETURNS TABLE(enrolment_id uuid,programme_title text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT e.id,p.title FROM identity.principals i JOIN student_records.students s ON s.principal_id=i.id
 JOIN student_records.enrolments e ON e.student_id=s.id AND e.status IN ('active','completed')
 JOIN academic.programmes p ON p.id=e.programme_id
 WHERE i.active AND i.issuer=p_issuer AND i.subject=p_subject AND EXISTS(SELECT 1 FROM identity.role_assignments r WHERE r.principal_id=i.id AND r.role='student')
 ORDER BY p.title,e.created_at DESC;
$$;
REVOKE ALL ON FUNCTION assessment.my_transcript_eligibility(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION assessment.my_transcript_eligibility(text,text) TO prolearn_assignment_student;
\nCOMMIT;
