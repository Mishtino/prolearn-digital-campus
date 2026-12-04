BEGIN;
-- Existing institution-wide units remain read-only to lecturers. New units belong to one class.
ALTER TABLE learning.units ADD COLUMN class_id uuid;
ALTER TABLE learning.units ADD COLUMN revision integer NOT NULL DEFAULT 1 CHECK(revision>0);
ALTER TABLE learning.units ADD FOREIGN KEY(class_id,module_id) REFERENCES learning.class_modules(class_id,module_id);
ALTER TABLE learning.units DROP CONSTRAINT units_module_id_position_key;
CREATE UNIQUE INDEX units_shared_position ON learning.units(module_id,position) WHERE class_id IS NULL;
CREATE UNIQUE INDEX units_class_position ON learning.units(class_id,module_id,position) WHERE class_id IS NOT NULL;
CREATE OR REPLACE FUNCTION learning.resolve_my_units(p_issuer text,p_subject text,p_role text,p_class uuid,p_module bigint)
RETURNS TABLE(unit_id bigint,position integer,title text,content text)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT u.id,u.position,u.title,u.content FROM learning.units u
 WHERE u.module_id=p_module AND u.published AND (u.class_id IS NULL OR u.class_id=p_class)
 AND EXISTS(SELECT 1 FROM learning.resolve_my_modules(p_issuer,p_subject,p_role) m WHERE m.class_id=p_class AND m.module_id=p_module)
 ORDER BY u.position,u.id;
$$;
CREATE ROLE prolearn_learning_author NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT USAGE ON SCHEMA learning TO prolearn_learning_author;
CREATE FUNCTION learning.lecturer_units(p_issuer text,p_subject text,p_class uuid,p_module bigint)
RETURNS TABLE(unit_id bigint,position integer,title text,content text,published boolean,revision integer)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT u.id,u.position,u.title,u.content,u.published,u.revision FROM learning.units u
 WHERE u.class_id=p_class AND u.module_id=p_module
 AND EXISTS(SELECT 1 FROM learning.resolve_my_modules(p_issuer,p_subject,'lecturer') m WHERE m.class_id=p_class AND m.module_id=p_module)
 ORDER BY u.position,u.id;
$$;
CREATE FUNCTION learning.save_lecturer_unit(p_issuer text,p_subject text,p_class uuid,p_module bigint,p_unit bigint,p_revision integer,p_position integer,p_title text,p_content text,p_published boolean)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE saved bigint;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM learning.resolve_my_modules(p_issuer,p_subject,'lecturer') m WHERE m.class_id=p_class AND m.module_id=p_module) THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF p_position IS NULL OR p_position NOT BETWEEN 1 AND 10000 OR p_title IS NULL OR length(trim(p_title)) NOT BETWEEN 1 AND 200 OR p_content IS NULL OR length(p_content)>50000 OR p_published IS NULL OR (p_published AND length(trim(p_content))=0) THEN RAISE EXCEPTION 'Invalid lesson' USING ERRCODE='22023'; END IF;
 IF p_unit IS NULL THEN
  INSERT INTO learning.units(class_id,module_id,position,title,content,published) VALUES(p_class,p_module,p_position,trim(p_title),p_content,p_published) RETURNING id INTO saved;
 ELSE
  UPDATE learning.units SET position=p_position,title=trim(p_title),content=p_content,published=p_published,revision=revision+1 WHERE id=p_unit AND class_id=p_class AND module_id=p_module AND revision=p_revision RETURNING id INTO saved;
  IF saved IS NULL THEN RAISE EXCEPTION 'Lesson changed or unavailable' USING ERRCODE='40001'; END IF;
 END IF;
 RETURN saved;
END;
$$;
REVOKE ALL ON FUNCTION learning.lecturer_units(text,text,uuid,bigint),learning.save_lecturer_unit(text,text,uuid,bigint,bigint,integer,integer,text,text,boolean) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION learning.lecturer_units(text,text,uuid,bigint),learning.save_lecturer_unit(text,text,uuid,bigint,bigint,integer,integer,text,text,boolean) TO prolearn_learning_author;
COMMIT;
