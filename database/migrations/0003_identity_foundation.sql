BEGIN;
CREATE SCHEMA identity;
REVOKE ALL ON SCHEMA identity FROM PUBLIC;
CREATE TABLE identity.principals (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), issuer text NOT NULL CHECK(length(trim(issuer))>0), subject text NOT NULL CHECK(length(trim(subject))>0), active boolean NOT NULL DEFAULT true, created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(issuer,subject));
CREATE TABLE identity.role_assignments (principal_id uuid NOT NULL REFERENCES identity.principals(id), role text NOT NULL CHECK(role IN ('student','lecturer','registrar','finance','administrator')), granted_at timestamptz NOT NULL DEFAULT now(), PRIMARY KEY(principal_id,role));
ALTER TABLE identity.principals ENABLE ROW LEVEL SECURITY;
ALTER TABLE identity.role_assignments ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA identity FROM PUBLIC;
COMMIT;
