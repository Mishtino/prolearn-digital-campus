BEGIN;
CREATE FUNCTION teaching.admin_list_notices(p_issuer text,p_subject text,p_before timestamptz DEFAULT NULL)
RETURNS TABLE(id uuid,title text,body text,category text,event_date date,created_at timestamptz,published_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='administrator') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 RETURN QUERY SELECT n.id,n.title,n.body,n.category,n.event_date,n.created_at,n.published_at FROM teaching.academic_notices n WHERE p_before IS NULL OR n.created_at<p_before ORDER BY n.created_at DESC,n.id DESC LIMIT 50;
END;
$$;
REVOKE ALL ON FUNCTION teaching.admin_list_notices(text,text,timestamptz) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION teaching.admin_list_notices(text,text,timestamptz) TO prolearn_notice_writer;
COMMIT;
