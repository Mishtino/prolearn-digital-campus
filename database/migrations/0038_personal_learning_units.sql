BEGIN;
-- Units are shared by a module, but access is scoped to an authorized class allocation.
CREATE FUNCTION learning.resolve_my_units(p_issuer text,p_subject text,p_role text,p_class uuid,p_module bigint)
RETURNS TABLE(unit_id bigint,position integer,title text,content text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT u.id,u.position,u.title,u.content
 FROM learning.units u
 WHERE u.module_id=p_module AND u.published
 AND EXISTS (
  SELECT 1 FROM learning.resolve_my_modules(p_issuer,p_subject,p_role) m
  WHERE m.class_id=p_class AND m.module_id=p_module
 )
 ORDER BY u.position,u.id;
$$;
REVOKE ALL ON FUNCTION learning.resolve_my_units(text,text,text,uuid,bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION learning.resolve_my_units(text,text,text,uuid,bigint) TO prolearn_learning_reader;
COMMIT;
