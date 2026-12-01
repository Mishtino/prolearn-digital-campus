BEGIN;
CREATE TABLE student_records.invitation_requests (
 id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
 administrator_id uuid NOT NULL REFERENCES identity.principals(id),
 email text NOT NULL CHECK(length(email) BETWEEN 3 AND 254 AND email=lower(trim(email))),
 student_number text NOT NULL CHECK(student_number ~ '^[A-Z0-9-]{4,32}$'),
 status text NOT NULL DEFAULT 'reserved' CHECK(status IN ('reserved','dispatching','registered','reconciliation_required','provider_outcome_unknown')),
 provider_subject text,
 student_id uuid REFERENCES student_records.students(id),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now(),
 UNIQUE(email), UNIQUE(student_number),
 CHECK(status <> 'registered' OR (student_id IS NOT NULL AND provider_subject IS NOT NULL))
);
ALTER TABLE student_records.invitation_requests ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON student_records.invitation_requests FROM PUBLIC;
CREATE FUNCTION student_records.reserve_invitation(p_issuer text,p_subject text,p_email text,p_number text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE v_admin uuid; v_id uuid;
BEGIN
 SELECT p.id INTO v_admin FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id
 WHERE p.issuer=p_issuer AND p.subject=p_subject AND p.active AND r.role='administrator';
 IF v_admin IS NULL THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 IF EXISTS(SELECT 1 FROM student_records.students WHERE student_number=p_number) THEN
 RAISE EXCEPTION 'Student number already registered' USING ERRCODE='23505'; END IF;
 INSERT INTO student_records.invitation_requests(administrator_id,email,student_number)
 VALUES(v_admin,lower(trim(p_email)),p_number) RETURNING id INTO v_id;
 RETURN v_id;
END;
$$;
REVOKE ALL ON FUNCTION student_records.reserve_invitation(text,text,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION student_records.reserve_invitation(text,text,text,text) TO prolearn_student_provisioner;
COMMIT;
