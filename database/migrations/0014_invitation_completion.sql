BEGIN;
CREATE FUNCTION student_records.complete_invitation(p_issuer text,p_subject text,p_id uuid,p_provider_subject text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE q student_records.invitation_requests%ROWTYPE; v_student uuid;
BEGIN
 SELECT i.* INTO q FROM student_records.invitation_requests i
 JOIN identity.principals p ON p.id=i.administrator_id
 JOIN identity.role_assignments r ON r.principal_id=p.id AND r.role='administrator'
 WHERE i.id=p_id AND p.issuer=p_issuer AND p.subject=p_subject AND p.active
 FOR UPDATE OF i;
 IF NOT FOUND THEN RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501'; END IF;
 IF q.status='registered' AND q.provider_subject=p_provider_subject THEN RETURN q.student_id; END IF;
 IF q.status NOT IN ('dispatching','reconciliation_required') OR p_provider_subject IS NULL OR length(trim(p_provider_subject))=0
 OR (q.provider_subject IS NOT NULL AND q.provider_subject<>p_provider_subject) THEN
 RAISE EXCEPTION 'Invalid invitation state' USING ERRCODE='22023'; END IF;
 v_student:=student_records.provision_student(p_issuer,p_subject,p_issuer,p_provider_subject,q.student_number);
 UPDATE student_records.invitation_requests SET status='registered',student_id=v_student,provider_subject=p_provider_subject,updated_at=now() WHERE id=p_id;
 RETURN v_student;
END;
$$;
REVOKE ALL ON FUNCTION student_records.complete_invitation(text,text,uuid,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION student_records.complete_invitation(text,text,uuid,text) TO prolearn_student_provisioner;
COMMIT;
