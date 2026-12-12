BEGIN;
CREATE TABLE teaching.session_changes (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 session_id uuid NOT NULL REFERENCES teaching.sessions(id),
 changed_by uuid NOT NULL REFERENCES identity.principals(id),
 previous_start timestamptz NOT NULL,
 previous_end timestamptz NOT NULL,
 new_start timestamptz NOT NULL,
 new_end timestamptz NOT NULL,
 changed_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE teaching.session_changes ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON teaching.session_changes FROM PUBLIC;
CREATE FUNCTION teaching.admin_reschedule_session(p_issuer text,p_subject text,p_id uuid,p_expected_start timestamptz,p_start timestamptz,p_end timestamptz)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE actor uuid; old_session teaching.sessions%ROWTYPE;
BEGIN
 SELECT p.id INTO actor FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='administrator';
 IF actor IS NULL THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF p_start IS NULL OR p_end IS NULL OR p_start<=now() OR p_end<=p_start OR p_end-p_start>interval '12 hours' THEN RAISE EXCEPTION 'Invalid session' USING ERRCODE='22023'; END IF;
 LOCK TABLE teaching.sessions IN SHARE ROW EXCLUSIVE MODE;
 SELECT * INTO old_session FROM teaching.sessions WHERE id=p_id AND cancelled_at IS NULL AND starts_at>now() AND starts_at=p_expected_start FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 IF EXISTS(SELECT 1 FROM teaching.sessions s WHERE s.id<>p_id AND s.cancelled_at IS NULL AND s.starts_at<p_end AND s.ends_at>p_start AND (s.class_id=old_session.class_id OR s.lecturer_id=old_session.lecturer_id OR s.room_id=old_session.room_id)) THEN RAISE EXCEPTION 'Scheduling conflict' USING ERRCODE='23P01'; END IF;
 UPDATE teaching.sessions SET starts_at=p_start,ends_at=p_end WHERE id=p_id;
 INSERT INTO teaching.session_changes(session_id,changed_by,previous_start,previous_end,new_start,new_end) VALUES(p_id,actor,old_session.starts_at,old_session.ends_at,p_start,p_end);
 RETURN true;
END;
$$;
REVOKE ALL ON FUNCTION teaching.admin_reschedule_session(text,text,uuid,timestamptz,timestamptz,timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION teaching.admin_reschedule_session(text,text,uuid,timestamptz,timestamptz,timestamptz) TO prolearn_timetable_writer;
COMMIT;
