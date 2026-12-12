BEGIN;
CREATE FUNCTION teaching.admin_create_room(p_issuer text,p_subject text,p_code text,p_capacity integer)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE rid uuid;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='administrator') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF p_code IS NULL OR p_code !~ '^[A-Z0-9-]{2,32}$' OR p_capacity IS NULL OR p_capacity NOT BETWEEN 1 AND 10000 THEN RAISE EXCEPTION 'Invalid room' USING ERRCODE='22023'; END IF;
 INSERT INTO teaching.rooms(code,capacity) VALUES(p_code,p_capacity) RETURNING id INTO rid;
 RETURN rid;
END;
$$;
CREATE FUNCTION teaching.admin_timetable(p_issuer text,p_subject text,p_start timestamptz,p_end timestamptz)
RETURNS TABLE(session_id uuid,class_code text,room_code text,starts_at timestamptz,ends_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='administrator') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF p_start IS NULL OR p_end IS NULL OR p_end<=p_start OR p_end-p_start>interval '31 days' THEN RAISE EXCEPTION 'Invalid range' USING ERRCODE='22023'; END IF;
 RETURN QUERY SELECT s.id,c.code,r.code,s.starts_at,s.ends_at FROM teaching.sessions s JOIN teaching.classes c ON c.id=s.class_id JOIN teaching.rooms r ON r.id=s.room_id WHERE s.starts_at<p_end AND s.ends_at>p_start ORDER BY s.starts_at,s.id LIMIT 500;
END;
$$;
REVOKE ALL ON FUNCTION teaching.admin_create_room(text,text,text,integer),teaching.admin_timetable(text,text,timestamptz,timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION teaching.admin_create_room(text,text,text,integer) TO prolearn_timetable_writer;
GRANT EXECUTE ON FUNCTION teaching.admin_timetable(text,text,timestamptz,timestamptz) TO prolearn_admin_reader;
COMMIT;
