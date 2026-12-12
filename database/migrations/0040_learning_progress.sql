BEGIN;
CREATE TABLE learning.unit_completion (
 principal_id uuid NOT NULL REFERENCES identity.principals(id),
 class_id uuid NOT NULL,
 module_id bigint NOT NULL,
 unit_id bigint NOT NULL REFERENCES learning.units(id),
 completed_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(principal_id,class_id,module_id,unit_id),
 FOREIGN KEY(class_id,module_id) REFERENCES learning.class_modules(class_id,module_id)
);
ALTER TABLE learning.unit_completion ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON learning.unit_completion FROM PUBLIC;
CREATE ROLE prolearn_learning_progress NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT USAGE ON SCHEMA learning TO prolearn_learning_progress;
CREATE FUNCTION learning.my_unit_completion(p_issuer text,p_subject text,p_class uuid,p_module bigint)
RETURNS TABLE(unit_id bigint)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT c.unit_id FROM learning.unit_completion c
 JOIN identity.principals p ON p.id=c.principal_id AND p.active
 JOIN learning.resolve_my_units(p_issuer,p_subject,'student',p_class,p_module) u ON u.unit_id=c.unit_id
 WHERE p.issuer=p_issuer AND p.subject=p_subject AND c.class_id=p_class AND c.module_id=p_module;
$$;
CREATE FUNCTION learning.set_my_unit_completion(p_issuer text,p_subject text,p_class uuid,p_module bigint,p_unit bigint,p_completed boolean)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE actor uuid;
BEGIN
 SELECT p.id INTO actor FROM identity.principals p WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject;
 IF actor IS NULL OR p_completed IS NULL OR NOT EXISTS(SELECT 1 FROM learning.resolve_my_units(p_issuer,p_subject,'student',p_class,p_module) u WHERE u.unit_id=p_unit) THEN
  RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501';
 END IF;
 IF p_completed THEN
  INSERT INTO learning.unit_completion(principal_id,class_id,module_id,unit_id) VALUES(actor,p_class,p_module,p_unit) ON CONFLICT DO NOTHING;
 ELSE
  DELETE FROM learning.unit_completion WHERE principal_id=actor AND class_id=p_class AND module_id=p_module AND unit_id=p_unit;
 END IF;
 RETURN p_completed;
END;
$$;
REVOKE ALL ON FUNCTION learning.my_unit_completion(text,text,uuid,bigint),learning.set_my_unit_completion(text,text,uuid,bigint,bigint,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION learning.my_unit_completion(text,text,uuid,bigint),learning.set_my_unit_completion(text,text,uuid,bigint,bigint,boolean) TO prolearn_learning_progress;
COMMIT;
