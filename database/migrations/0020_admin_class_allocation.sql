BEGIN;
CREATE FUNCTION teaching.admin_lecturers(p_issuer text,p_subject text)
RETURNS TABLE(lecturer_id uuid,assigned_classes bigint)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='administrator') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 RETURN QUERY SELECT p.id,count(a.class_id) FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id LEFT JOIN teaching.assignments a ON a.lecturer_id=p.id WHERE p.active AND r.role='lecturer' GROUP BY p.id ORDER BY p.id LIMIT 100;
END;
$$;
CREATE FUNCTION teaching.admin_classes(p_issuer text,p_subject text)
RETURNS TABLE(class_id uuid,code text,title text)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='administrator') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 RETURN QUERY SELECT c.id,c.code,c.title FROM teaching.classes c ORDER BY c.code LIMIT 100;
END;
$$;
CREATE FUNCTION teaching.admin_allocate_lecturer(p_issuer text,p_subject text,p_class uuid,p_lecturer uuid)
RETURNS void LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='administrator') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS(SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.id=p_lecturer AND p.active AND r.role='lecturer') THEN RAISE EXCEPTION 'Invalid lecturer' USING ERRCODE='22023'; END IF;
 INSERT INTO teaching.assignments(class_id,lecturer_id) VALUES(p_class,p_lecturer) ON CONFLICT DO NOTHING;
END;
$$;
REVOKE ALL ON FUNCTION teaching.admin_lecturers(text,text),teaching.admin_classes(text,text),teaching.admin_allocate_lecturer(text,text,uuid,uuid) FROM PUBLIC;
CREATE ROLE prolearn_class_allocator NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT USAGE ON SCHEMA teaching TO prolearn_admin_reader,prolearn_class_allocator;
GRANT EXECUTE ON FUNCTION teaching.admin_lecturers(text,text),teaching.admin_classes(text,text) TO prolearn_admin_reader;
GRANT EXECUTE ON FUNCTION teaching.admin_allocate_lecturer(text,text,uuid,uuid) TO prolearn_class_allocator;
COMMIT;
