BEGIN;
CREATE TABLE learning.class_modules (
 class_id uuid NOT NULL REFERENCES teaching.classes(id),
 module_id bigint NOT NULL REFERENCES learning.modules(id),
 allocated_by uuid NOT NULL REFERENCES identity.principals(id),
 allocated_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(class_id,module_id)
);
ALTER TABLE learning.class_modules ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON learning.class_modules FROM PUBLIC;
CREATE ROLE prolearn_learning_allocator NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT USAGE ON SCHEMA learning TO prolearn_learning_allocator;
CREATE FUNCTION learning.admin_allocate_module(p_issuer text,p_subject text,p_class uuid,p_module bigint)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE actor uuid;
BEGIN
 SELECT p.id INTO actor FROM identity.principals p WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND EXISTS(SELECT 1 FROM identity.role_assignments r WHERE r.principal_id=p.id AND r.role='administrator');
 IF actor IS NULL THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF NOT EXISTS(SELECT 1 FROM teaching.classes c JOIN learning.modules m ON m.programme_id=c.programme_id WHERE c.id=p_class AND m.id=p_module) THEN RAISE EXCEPTION 'Module and class programme mismatch' USING ERRCODE='22023'; END IF;
 INSERT INTO learning.class_modules(class_id,module_id,allocated_by) VALUES(p_class,p_module,actor) ON CONFLICT DO NOTHING;
 RETURN FOUND;
END;
$$;
REVOKE ALL ON FUNCTION learning.admin_allocate_module(text,text,uuid,bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION learning.admin_allocate_module(text,text,uuid,bigint) TO prolearn_learning_allocator;
COMMIT;
