BEGIN;
CREATE TABLE teaching.notice_reads (
 notice_id uuid NOT NULL REFERENCES teaching.academic_notices(id),
 principal_id uuid NOT NULL REFERENCES identity.principals(id),
 read_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(notice_id,principal_id)
);
ALTER TABLE teaching.notice_reads ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON teaching.notice_reads FROM PUBLIC;
CREATE FUNCTION teaching.mark_notice_read(p_issuer text,p_subject text,p_notice uuid)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE actor uuid;
BEGIN
 SELECT p.id INTO actor FROM identity.principals p WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND EXISTS(SELECT 1 FROM identity.role_assignments r WHERE r.principal_id=p.id AND r.role IN ('student','lecturer'));
 IF actor IS NULL THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS(SELECT 1 FROM teaching.academic_notices n WHERE n.id=p_notice AND n.published_at IS NOT NULL) THEN RETURN false; END IF;
 INSERT INTO teaching.notice_reads(notice_id,principal_id) VALUES(p_notice,actor) ON CONFLICT DO NOTHING;
 RETURN true;
END;
$$;
CREATE FUNCTION teaching.resolve_notice_read_states(p_issuer text,p_subject text)
RETURNS TABLE(notice_id uuid,read_at timestamptz) LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE actor uuid;
BEGIN
 SELECT p.id INTO actor FROM identity.principals p WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND EXISTS(SELECT 1 FROM identity.role_assignments r WHERE r.principal_id=p.id AND r.role IN ('student','lecturer'));
 IF actor IS NULL THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 RETURN QUERY SELECT nr.notice_id,nr.read_at FROM teaching.notice_reads nr JOIN (SELECT n.id FROM teaching.academic_notices n WHERE n.published_at IS NOT NULL ORDER BY n.published_at DESC,n.id DESC LIMIT 50) recent ON recent.id=nr.notice_id WHERE nr.principal_id=actor;
END;
$$;
REVOKE ALL ON FUNCTION teaching.mark_notice_read(text,text,uuid), teaching.resolve_notice_read_states(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION teaching.mark_notice_read(text,text,uuid), teaching.resolve_notice_read_states(text,text) TO prolearn_notice_reader;
COMMIT;
