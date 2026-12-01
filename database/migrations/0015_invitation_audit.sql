BEGIN;
CREATE TABLE student_records.invitation_audit (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 invitation_id uuid NOT NULL REFERENCES student_records.invitation_requests(id),
 administrator_id uuid NOT NULL REFERENCES identity.principals(id),
 previous_status text,
 new_status text NOT NULL,
 occurred_at timestamptz NOT NULL DEFAULT clock_timestamp()
);
ALTER TABLE student_records.invitation_audit ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON student_records.invitation_audit FROM PUBLIC, prolearn_student_provisioner, prolearn_identity_resolver;
CREATE FUNCTION student_records.audit_invitation_transition()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF TG_OP='INSERT' THEN
 INSERT INTO student_records.invitation_audit(invitation_id,administrator_id,new_status) VALUES(NEW.id,NEW.administrator_id,NEW.status);
 ELSIF OLD.status IS DISTINCT FROM NEW.status THEN
 INSERT INTO student_records.invitation_audit(invitation_id,administrator_id,previous_status,new_status) VALUES(NEW.id,NEW.administrator_id,OLD.status,NEW.status);
 END IF;
 RETURN NEW;
END;
$$;
REVOKE ALL ON FUNCTION student_records.audit_invitation_transition() FROM PUBLIC;
CREATE TRIGGER invitation_audit_transition AFTER INSERT OR UPDATE ON student_records.invitation_requests FOR EACH ROW EXECUTE FUNCTION student_records.audit_invitation_transition();
COMMIT;
