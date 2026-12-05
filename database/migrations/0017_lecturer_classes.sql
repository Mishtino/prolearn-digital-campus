BEGIN;
CREATE FUNCTION teaching.resolve_lecturer_classes(p_issuer text,p_subject text)
RETURNS TABLE(class_id uuid,code text,title text,programme_id bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT c.id,c.code,c.title,c.programme_id FROM teaching.classes c
 JOIN teaching.assignments a ON a.class_id=c.id
 JOIN identity.principals p ON p.id=a.lecturer_id
 JOIN identity.role_assignments r ON r.principal_id=p.id
 WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='lecturer'
 ORDER BY c.code
$$;
REVOKE ALL ON FUNCTION teaching.resolve_lecturer_classes(text,text) FROM PUBLIC;
CREATE ROLE prolearn_lecturer_reader NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT USAGE ON SCHEMA teaching TO prolearn_lecturer_reader;
GRANT EXECUTE ON FUNCTION teaching.resolve_lecturer_classes(text,text) TO prolearn_lecturer_reader;
COMMIT;
