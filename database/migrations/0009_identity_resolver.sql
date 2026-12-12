-- Trusted backend only: validate issuer and subject from a verified token before calling.
BEGIN;
CREATE ROLE prolearn_identity_resolver NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
CREATE FUNCTION identity.resolve_roles(p_issuer text,p_subject text) RETURNS text[] LANGUAGE sql STABLE SECURITY DEFINER SET search_path = pg_catalog AS $$ SELECT COALESCE(array_agg(r.role ORDER BY r.role),ARRAY[]::text[]) FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id WHERE p.issuer=p_issuer AND p.subject=p_subject AND p.active $$;
REVOKE ALL ON FUNCTION identity.resolve_roles(text,text) FROM PUBLIC;
GRANT USAGE ON SCHEMA identity TO prolearn_identity_resolver;
GRANT EXECUTE ON FUNCTION identity.resolve_roles(text,text) TO prolearn_identity_resolver;
COMMIT;
