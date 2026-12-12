BEGIN;
CREATE FUNCTION admissions.admin_queue(p_issuer text,p_subject text)
RETURNS TABLE(application_id uuid,programme_id bigint,cycle_id bigint,status text,created_at timestamptz)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='administrator') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 RETURN QUERY SELECT a.id,a.programme_id,a.cycle_id,a.status,a.created_at FROM admissions.applications a WHERE a.status IN ('submitted','under_review') ORDER BY a.created_at,a.id LIMIT 100;
END;
$$;
CREATE FUNCTION admissions.admin_decide(p_issuer text,p_subject text,p_id uuid,p_expected text,p_next text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role='administrator') THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF NOT COALESCE((p_expected='submitted' AND p_next='under_review') OR (p_expected='under_review' AND p_next IN ('accepted','rejected')),false) THEN RAISE EXCEPTION 'Invalid transition' USING ERRCODE='22023'; END IF;
 UPDATE admissions.applications SET status=p_next WHERE id=p_id AND status=p_expected;
 RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION admissions.admin_queue(text,text),admissions.admin_decide(text,text,uuid,text,text) FROM PUBLIC;
CREATE ROLE prolearn_admissions_writer NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT USAGE ON SCHEMA admissions TO prolearn_admin_reader,prolearn_admissions_writer;
GRANT EXECUTE ON FUNCTION admissions.admin_queue(text,text) TO prolearn_admin_reader;
GRANT EXECUTE ON FUNCTION admissions.admin_decide(text,text,uuid,text,text) TO prolearn_admissions_writer;
COMMIT;
