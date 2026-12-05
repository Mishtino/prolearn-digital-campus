BEGIN;
-- Only a trusted backend may supply verified administrator and provider identities.
CREATE FUNCTION student_records.provision_student(
 p_admin_issuer text,p_admin_subject text,p_student_issuer text,p_student_subject text,p_student_number text
) RETURNS uuid LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE v_principal uuid; v_student uuid;
BEGIN
 IF NOT EXISTS (SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id
 WHERE p.issuer=p_admin_issuer AND p.subject=p_admin_subject AND p.active AND r.role='administrator') THEN
 RAISE EXCEPTION 'Not authorized' USING ERRCODE='42501';
 END IF;
 IF p_student_issuer IS DISTINCT FROM p_admin_issuer OR p_student_subject IS NULL OR length(trim(p_student_subject))=0 THEN
 RAISE EXCEPTION 'Invalid student identity' USING ERRCODE='22023';
 END IF;
 -- Reject existing identities rather than silently changing their roles.
 INSERT INTO identity.principals(issuer,subject) VALUES(p_student_issuer,p_student_subject) RETURNING id INTO v_principal;
 INSERT INTO identity.role_assignments(principal_id,role) VALUES(v_principal,'student');
 INSERT INTO student_records.students(principal_id,student_number) VALUES(v_principal,p_student_number) RETURNING id INTO v_student;
 RETURN v_student;
END;
$$;
REVOKE ALL ON FUNCTION student_records.provision_student(text,text,text,text,text) FROM PUBLIC;
CREATE ROLE prolearn_student_provisioner NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT USAGE ON SCHEMA student_records TO prolearn_student_provisioner;
GRANT EXECUTE ON FUNCTION student_records.provision_student(text,text,text,text,text) TO prolearn_student_provisioner;
COMMIT;
