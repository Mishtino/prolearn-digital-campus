BEGIN;
CREATE FUNCTION student_records.admin_enrol(p_issuer text,p_subject text,p_number text,p_programme bigint)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE sid uuid; eid uuid;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='administrator') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 SELECT s.id INTO sid FROM student_records.students s JOIN identity.principals p ON p.id=s.principal_id WHERE s.student_number=p_number AND p.active;
 IF sid IS NULL THEN RAISE EXCEPTION 'Invalid student' USING ERRCODE='22023'; END IF;
 INSERT INTO student_records.enrolments(student_id,programme_id,status) VALUES(sid,p_programme,'pending') RETURNING id INTO eid;
 RETURN eid;
END;
$$;
CREATE FUNCTION teaching.admin_add_roster(p_issuer text,p_subject text,p_class uuid,p_enrolment uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='administrator') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS(SELECT 1 FROM student_records.enrolments e JOIN teaching.classes c ON c.programme_id=e.programme_id WHERE e.id=p_enrolment AND c.id=p_class AND e.status='active') THEN RAISE EXCEPTION 'Invalid enrolment' USING ERRCODE='22023'; END IF;
 INSERT INTO teaching.roster(class_id,enrolment_id) VALUES(p_class,p_enrolment) ON CONFLICT DO NOTHING;
END;
$$;
REVOKE ALL ON FUNCTION student_records.admin_enrol(text,text,text,bigint),teaching.admin_add_roster(text,text,uuid,uuid) FROM PUBLIC;
CREATE ROLE prolearn_enrolment_writer NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT USAGE ON SCHEMA student_records,teaching TO prolearn_enrolment_writer;
GRANT EXECUTE ON FUNCTION student_records.admin_enrol(text,text,text,bigint),teaching.admin_add_roster(text,text,uuid,uuid) TO prolearn_enrolment_writer;
COMMIT;
