BEGIN;
CREATE FUNCTION teaching.resolve_student_timetable(p_issuer text,p_subject text,p_start timestamptz,p_end timestamptz)
RETURNS TABLE(session_id uuid,class_code text,room_code text,starts_at timestamptz,ends_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT DISTINCT x.id,c.code,r.code,x.starts_at,x.ends_at FROM identity.principals p JOIN identity.role_assignments ra ON ra.principal_id=p.id AND ra.role='student' JOIN student_records.students s ON s.principal_id=p.id JOIN student_records.enrolments e ON e.student_id=s.id AND e.status='active' JOIN teaching.roster tr ON tr.enrolment_id=e.id JOIN teaching.classes c ON c.id=tr.class_id AND c.programme_id=e.programme_id JOIN teaching.sessions x ON x.class_id=c.id JOIN teaching.rooms r ON r.id=x.room_id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND p_end>p_start AND p_end-p_start<=interval '31 days' AND x.starts_at<p_end AND x.ends_at>p_start ORDER BY x.starts_at,x.id LIMIT 500;
$$;
CREATE FUNCTION teaching.resolve_lecturer_timetable(p_issuer text,p_subject text,p_start timestamptz,p_end timestamptz)
RETURNS TABLE(session_id uuid,class_code text,room_code text,starts_at timestamptz,ends_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT x.id,c.code,r.code,x.starts_at,x.ends_at FROM identity.principals p JOIN identity.role_assignments ra ON ra.principal_id=p.id AND ra.role='lecturer' JOIN teaching.sessions x ON x.lecturer_id=p.id JOIN teaching.classes c ON c.id=x.class_id JOIN teaching.rooms r ON r.id=x.room_id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND p_end>p_start AND p_end-p_start<=interval '31 days' AND x.starts_at<p_end AND x.ends_at>p_start ORDER BY x.starts_at,x.id LIMIT 500;
$$;
REVOKE ALL ON FUNCTION teaching.resolve_student_timetable(text,text,timestamptz,timestamptz),teaching.resolve_lecturer_timetable(text,text,timestamptz,timestamptz) FROM PUBLIC;
GRANT USAGE ON SCHEMA teaching TO prolearn_identity_resolver;
GRANT EXECUTE ON FUNCTION teaching.resolve_student_timetable(text,text,timestamptz,timestamptz) TO prolearn_identity_resolver;
GRANT EXECUTE ON FUNCTION teaching.resolve_lecturer_timetable(text,text,timestamptz,timestamptz) TO prolearn_lecturer_reader;
COMMIT;
