BEGIN;
CREATE SCHEMA teaching;
REVOKE ALL ON SCHEMA teaching FROM PUBLIC;
CREATE TABLE teaching.classes(id uuid PRIMARY KEY DEFAULT gen_random_uuid(), programme_id bigint NOT NULL REFERENCES academic.programmes(id), code text NOT NULL UNIQUE, title text NOT NULL);
CREATE TABLE teaching.assignments(class_id uuid REFERENCES teaching.classes(id), lecturer_id uuid REFERENCES identity.principals(id), PRIMARY KEY(class_id,lecturer_id));
CREATE TABLE teaching.roster(class_id uuid REFERENCES teaching.classes(id), enrolment_id uuid REFERENCES student_records.enrolments(id), PRIMARY KEY(class_id,enrolment_id));
CREATE TABLE teaching.attendance(class_id uuid NOT NULL,enrolment_id uuid NOT NULL,lesson_date date NOT NULL,status text NOT NULL CHECK(status IN ('present','absent','late')),recorded_by uuid NOT NULL REFERENCES identity.principals(id),updated_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(class_id,enrolment_id,lesson_date),FOREIGN KEY(class_id,enrolment_id) REFERENCES teaching.roster(class_id,enrolment_id));
ALTER TABLE teaching.classes ENABLE ROW LEVEL SECURITY;
ALTER TABLE teaching.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE teaching.roster ENABLE ROW LEVEL SECURITY;
ALTER TABLE teaching.attendance ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA teaching FROM PUBLIC;
CREATE FUNCTION teaching.record_attendance(p_issuer text,p_subject text,p_class uuid,p_enrolment uuid,p_date date,p_status text) RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE actor uuid;
BEGIN
 SELECT p.id INTO actor FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id JOIN teaching.assignments a ON a.lecturer_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='lecturer' AND a.class_id=p_class;
 IF actor IS NULL THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS(SELECT 1 FROM teaching.roster t JOIN student_records.enrolments e ON e.id=t.enrolment_id JOIN teaching.classes c ON c.id=t.class_id WHERE t.class_id=p_class AND t.enrolment_id=p_enrolment AND e.status='active' AND e.programme_id=c.programme_id) THEN RAISE EXCEPTION 'Invalid enrolment' USING ERRCODE='22023'; END IF;
 IF p_date IS NULL OR p_date>current_date THEN RAISE EXCEPTION 'Invalid date' USING ERRCODE='22023'; END IF;
 INSERT INTO teaching.attendance(class_id,enrolment_id,lesson_date,status,recorded_by) VALUES(p_class,p_enrolment,p_date,p_status,actor)
 ON CONFLICT(class_id,enrolment_id,lesson_date) DO UPDATE SET status=EXCLUDED.status,recorded_by=EXCLUDED.recorded_by,updated_at=now();
END;
$$;
REVOKE ALL ON FUNCTION teaching.record_attendance(text,text,uuid,uuid,date,text) FROM PUBLIC;
CREATE ROLE prolearn_attendance_writer NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT USAGE ON SCHEMA teaching TO prolearn_attendance_writer;
GRANT EXECUTE ON FUNCTION teaching.record_attendance(text,text,uuid,uuid,date,text) TO prolearn_attendance_writer;
COMMIT;
