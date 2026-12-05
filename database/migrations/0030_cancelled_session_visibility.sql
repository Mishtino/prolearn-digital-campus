BEGIN;
CREATE OR REPLACE FUNCTION teaching.admin_schedule(p_issuer text, p_subject text, p_class uuid, p_lecturer uuid, p_room uuid, p_start timestamp with time zone, p_end timestamp with time zone)
 RETURNS uuid
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
DECLARE sid uuid;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='administrator') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF p_start IS NULL OR p_end IS NULL OR p_end<=p_start OR p_end-p_start>interval '12 hours' THEN RAISE EXCEPTION 'Invalid session' USING ERRCODE='22023'; END IF;
 LOCK TABLE teaching.sessions IN SHARE ROW EXCLUSIVE MODE;
 IF EXISTS(SELECT 1 FROM teaching.sessions s WHERE s.cancelled_at IS NULL AND s.starts_at<p_end AND s.ends_at>p_start AND (s.class_id=p_class OR s.lecturer_id=p_lecturer OR s.room_id=p_room)) THEN RAISE EXCEPTION 'Scheduling conflict' USING ERRCODE='23P01'; END IF;
 INSERT INTO teaching.sessions(class_id,lecturer_id,room_id,starts_at,ends_at) VALUES(p_class,p_lecturer,p_room,p_start,p_end) RETURNING id INTO sid;
 RETURN sid;
END;
$function$;
CREATE OR REPLACE FUNCTION teaching.admin_timetable(p_issuer text, p_subject text, p_start timestamp with time zone, p_end timestamp with time zone)
 RETURNS TABLE(session_id uuid, class_code text, room_code text, starts_at timestamp with time zone, ends_at timestamp with time zone)
 LANGUAGE plpgsql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='administrator') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF p_start IS NULL OR p_end IS NULL OR p_end<=p_start OR p_end-p_start>interval '31 days' THEN RAISE EXCEPTION 'Invalid range' USING ERRCODE='22023'; END IF;
 RETURN QUERY SELECT s.id,c.code,r.code,s.starts_at,s.ends_at FROM teaching.sessions s JOIN teaching.classes c ON c.id=s.class_id JOIN teaching.rooms r ON r.id=s.room_id WHERE s.cancelled_at IS NULL AND s.starts_at<p_end AND s.ends_at>p_start ORDER BY s.starts_at,s.id LIMIT 500;
END;
$function$;
CREATE OR REPLACE FUNCTION teaching.check_roster_capacity()
 RETURNS trigger
 LANGUAGE plpgsql
 SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
BEGIN
 PERFORM pg_advisory_xact_lock(728251);
 IF EXISTS(SELECT 1 FROM teaching.sessions s JOIN teaching.rooms r ON r.id=s.room_id WHERE s.class_id=NEW.class_id AND s.cancelled_at IS NULL AND s.ends_at>now() AND r.capacity < (SELECT count(*) FROM teaching.roster tr JOIN student_records.enrolments e ON e.id=tr.enrolment_id WHERE tr.class_id=NEW.class_id AND e.status='active' AND tr.enrolment_id<>NEW.enrolment_id)+1) THEN RAISE EXCEPTION 'Room capacity exceeded' USING ERRCODE='23514'; END IF;
 RETURN NEW;
END;
$function$;
CREATE OR REPLACE FUNCTION teaching.resolve_lecturer_timetable(p_issuer text, p_subject text, p_start timestamp with time zone, p_end timestamp with time zone)
 RETURNS TABLE(session_id uuid, class_code text, room_code text, starts_at timestamp with time zone, ends_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
 SELECT x.id,c.code,r.code,x.starts_at,x.ends_at FROM identity.principals p JOIN identity.role_assignments ra ON ra.principal_id=p.id AND ra.role='lecturer' JOIN teaching.sessions x ON x.lecturer_id=p.id JOIN teaching.classes c ON c.id=x.class_id JOIN teaching.rooms r ON r.id=x.room_id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND p_end>p_start AND p_end-p_start<=interval '31 days' AND x.cancelled_at IS NULL AND x.starts_at<p_end AND x.ends_at>p_start ORDER BY x.starts_at,x.id LIMIT 500;
$function$;
CREATE OR REPLACE FUNCTION teaching.resolve_student_timetable(p_issuer text, p_subject text, p_start timestamp with time zone, p_end timestamp with time zone)
 RETURNS TABLE(session_id uuid, class_code text, room_code text, starts_at timestamp with time zone, ends_at timestamp with time zone)
 LANGUAGE sql
 STABLE SECURITY DEFINER
 SET search_path TO 'pg_catalog'
AS $function$
 SELECT DISTINCT x.id,c.code,r.code,x.starts_at,x.ends_at FROM identity.principals p JOIN identity.role_assignments ra ON ra.principal_id=p.id AND ra.role='student' JOIN student_records.students s ON s.principal_id=p.id JOIN student_records.enrolments e ON e.student_id=s.id AND e.status='active' JOIN teaching.roster tr ON tr.enrolment_id=e.id JOIN teaching.classes c ON c.id=tr.class_id AND c.programme_id=e.programme_id JOIN teaching.sessions x ON x.class_id=c.id JOIN teaching.rooms r ON r.id=x.room_id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND p_end>p_start AND p_end-p_start<=interval '31 days' AND x.cancelled_at IS NULL AND x.starts_at<p_end AND x.ends_at>p_start ORDER BY x.starts_at,x.id LIMIT 500;
$function$;
COMMIT;
