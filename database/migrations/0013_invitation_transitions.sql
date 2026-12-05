BEGIN;
CREATE FUNCTION student_records.claim_invitation(p_issuer text,p_subject text,p_id uuid)
RETURNS TABLE(email text,student_number text) LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
 UPDATE student_records.invitation_requests q SET status='dispatching',updated_at=now()
 WHERE q.id=p_id AND q.status='reserved' AND EXISTS(
 SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id
 WHERE p.id=q.administrator_id AND p.issuer=p_issuer AND p.subject=p_subject AND p.active AND r.role='administrator')
 RETURNING q.email,q.student_number
$$;
CREATE FUNCTION student_records.record_invitation_failure(p_issuer text,p_subject text,p_id uuid,p_status text,p_provider_subject text)
RETURNS boolean LANGUAGE sql SECURITY DEFINER SET search_path=pg_catalog AS $$
 WITH changed AS (
 UPDATE student_records.invitation_requests q SET status=p_status,provider_subject=p_provider_subject,updated_at=now()
 WHERE q.id=p_id AND q.status='dispatching'
 AND ((p_status='provider_outcome_unknown' AND p_provider_subject IS NULL) OR
 (p_status='reconciliation_required' AND length(trim(p_provider_subject))>0))
 AND EXISTS(SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id
 WHERE p.id=q.administrator_id AND p.issuer=p_issuer AND p.subject=p_subject AND p.active AND r.role='administrator')
 RETURNING q.id) SELECT EXISTS(SELECT 1 FROM changed)
$$;
REVOKE ALL ON FUNCTION student_records.claim_invitation(text,text,uuid) FROM PUBLIC;
REVOKE ALL ON FUNCTION student_records.record_invitation_failure(text,text,uuid,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION student_records.claim_invitation(text,text,uuid) TO prolearn_student_provisioner;
GRANT EXECUTE ON FUNCTION student_records.record_invitation_failure(text,text,uuid,text,text) TO prolearn_student_provisioner;
COMMIT;
