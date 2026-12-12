BEGIN;
CREATE ROLE prolearn_notice_reader NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT USAGE ON SCHEMA teaching TO prolearn_notice_reader;
CREATE FUNCTION teaching.resolve_published_notices(p_issuer text,p_subject text)
RETURNS TABLE(id uuid,title text,body text,category text,event_date date,published_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role IN ('student','lecturer')) THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 RETURN QUERY SELECT n.id,n.title,n.body,n.category,n.event_date,n.published_at FROM teaching.academic_notices n WHERE n.published_at IS NOT NULL ORDER BY n.published_at DESC,n.id DESC LIMIT 50;
END;
$$;
REVOKE ALL ON FUNCTION teaching.resolve_published_notices(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION teaching.resolve_published_notices(text,text) TO prolearn_notice_reader;
COMMIT;
