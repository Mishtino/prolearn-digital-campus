BEGIN;
CREATE FUNCTION teaching.admin_create_class(p_issuer text,p_subject text,p_programme bigint,p_code text,p_title text)
RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE result uuid;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='administrator') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF p_code IS NULL OR p_code !~ '^[A-Z0-9][A-Z0-9-]{1,31}$' OR p_title IS NULL OR length(trim(p_title)) NOT BETWEEN 2 AND 160 THEN RAISE EXCEPTION 'Invalid class' USING ERRCODE='22023'; END IF;
 INSERT INTO teaching.classes(programme_id,code,title) VALUES(p_programme,p_code,trim(p_title)) RETURNING id INTO result;
 RETURN result;
END;
$$;
REVOKE ALL ON FUNCTION teaching.admin_create_class(text,text,bigint,text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION teaching.admin_create_class(text,text,bigint,text,text) TO prolearn_class_allocator;
COMMIT;
