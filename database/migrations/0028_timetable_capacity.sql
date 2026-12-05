BEGIN;
CREATE FUNCTION teaching.check_session_capacity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(728251);
 IF (SELECT count(*) FROM teaching.roster tr JOIN student_records.enrolments e ON e.id=tr.enrolment_id WHERE tr.class_id=NEW.class_id AND e.status='active') > (SELECT capacity FROM teaching.rooms WHERE id=NEW.room_id) THEN RAISE EXCEPTION 'Room capacity exceeded' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER session_capacity BEFORE INSERT OR UPDATE OF room_id,class_id ON teaching.sessions FOR EACH ROW EXECUTE FUNCTION teaching.check_session_capacity();
CREATE FUNCTION teaching.check_roster_capacity() RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 PERFORM pg_advisory_xact_lock(728251);
 IF EXISTS(SELECT 1 FROM teaching.sessions s JOIN teaching.rooms r ON r.id=s.room_id WHERE s.class_id=NEW.class_id AND s.ends_at>now() AND r.capacity < (SELECT count(*) FROM teaching.roster tr JOIN student_records.enrolments e ON e.id=tr.enrolment_id WHERE tr.class_id=NEW.class_id AND e.status='active' AND tr.enrolment_id<>NEW.enrolment_id)+1) THEN RAISE EXCEPTION 'Room capacity exceeded' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END;
$$;
CREATE TRIGGER roster_capacity BEFORE INSERT ON teaching.roster FOR EACH ROW EXECUTE FUNCTION teaching.check_roster_capacity();
REVOKE ALL ON FUNCTION teaching.check_session_capacity(),teaching.check_roster_capacity() FROM PUBLIC;
COMMIT;
