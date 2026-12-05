BEGIN;
CREATE TABLE teaching.rooms(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),code text NOT NULL UNIQUE,capacity integer NOT NULL CHECK(capacity>0));
CREATE TABLE teaching.sessions(id uuid PRIMARY KEY DEFAULT gen_random_uuid(),class_id uuid NOT NULL,lecturer_id uuid NOT NULL,room_id uuid NOT NULL REFERENCES teaching.rooms(id),starts_at timestamptz NOT NULL,ends_at timestamptz NOT NULL,CHECK(ends_at>starts_at),FOREIGN KEY(class_id,lecturer_id) REFERENCES teaching.assignments(class_id,lecturer_id));
ALTER TABLE teaching.rooms ENABLE ROW LEVEL SECURITY;
ALTER TABLE teaching.sessions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON teaching.rooms,teaching.sessions FROM PUBLIC;
CREATE FUNCTION teaching.admin_schedule(p_issuer text,p_subject text,p_class uuid,p_lecturer uuid,p_room uuid,p_start timestamptz,p_end timestamptz)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE sid uuid;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='administrator') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF p_start IS NULL OR p_end IS NULL OR p_end<=p_start OR p_end-p_start>interval '12 hours' THEN RAISE EXCEPTION 'Invalid session' USING ERRCODE='22023'; END IF;
 LOCK TABLE teaching.sessions IN SHARE ROW EXCLUSIVE MODE;
 IF EXISTS(SELECT 1 FROM teaching.sessions s WHERE s.starts_at<p_end AND s.ends_at>p_start AND (s.class_id=p_class OR s.lecturer_id=p_lecturer OR s.room_id=p_room)) THEN RAISE EXCEPTION 'Scheduling conflict' USING ERRCODE='23P01'; END IF;
 INSERT INTO teaching.sessions(class_id,lecturer_id,room_id,starts_at,ends_at) VALUES(p_class,p_lecturer,p_room,p_start,p_end) RETURNING id INTO sid;
 RETURN sid;
END;
$$;
REVOKE ALL ON FUNCTION teaching.admin_schedule(text,text,uuid,uuid,uuid,timestamptz,timestamptz) FROM PUBLIC;
CREATE ROLE prolearn_timetable_writer NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT USAGE ON SCHEMA teaching TO prolearn_timetable_writer;
GRANT EXECUTE ON FUNCTION teaching.admin_schedule(text,text,uuid,uuid,uuid,timestamptz,timestamptz) TO prolearn_timetable_writer;
COMMIT;
