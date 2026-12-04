BEGIN;
CREATE TABLE assessment.assignments (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 class_id uuid NOT NULL, module_id bigint NOT NULL,
 title text NOT NULL CHECK(length(trim(title)) BETWEEN 1 AND 200),
 instructions text NOT NULL CHECK(length(trim(instructions)) BETWEEN 1 AND 50000),
 due_at timestamptz NOT NULL, max_points integer NOT NULL CHECK(max_points BETWEEN 1 AND 10000),
 published boolean NOT NULL DEFAULT false,
 created_at timestamptz NOT NULL DEFAULT now(),
 FOREIGN KEY(class_id,module_id) REFERENCES learning.class_modules(class_id,module_id)
);
CREATE TABLE assessment.submissions (
 assignment_id bigint NOT NULL REFERENCES assessment.assignments(id),
 principal_id uuid NOT NULL REFERENCES identity.principals(id),
 answer text NOT NULL CHECK(length(trim(answer)) BETWEEN 1 AND 50000),
 submitted_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 PRIMARY KEY(assignment_id,principal_id)
);
ALTER TABLE assessment.assignments ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment.submissions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON assessment.assignments,assessment.submissions FROM PUBLIC;
CREATE ROLE prolearn_assignment_lecturer NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
CREATE ROLE prolearn_assignment_student NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT USAGE ON SCHEMA assessment TO prolearn_assignment_lecturer,prolearn_assignment_student;
CREATE FUNCTION assessment.create_assignment(p_issuer text,p_subject text,p_class uuid,p_module bigint,p_title text,p_instructions text,p_due timestamptz,p_points integer,p_publish boolean)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE new_id bigint;
BEGIN
 IF NOT EXISTS(SELECT 1 FROM learning.resolve_my_modules(p_issuer,p_subject,'lecturer') m WHERE m.class_id=p_class AND m.module_id=p_module) THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF p_due IS NULL OR p_due<=clock_timestamp() THEN RAISE EXCEPTION 'Invalid deadline' USING ERRCODE='22023'; END IF;
 INSERT INTO assessment.assignments(class_id,module_id,title,instructions,due_at,max_points,published) VALUES(p_class,p_module,trim(p_title),p_instructions,p_due,p_points,p_publish) RETURNING id INTO new_id;
 RETURN new_id;
END;
$$;
CREATE FUNCTION assessment.list_assignments(p_issuer text,p_subject text,p_role text,p_class uuid,p_module bigint)
RETURNS TABLE(assignment_id bigint,title text,instructions text,due_at timestamptz,max_points integer,published boolean,answer text,submitted_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT a.id,a.title,a.instructions,a.due_at,a.max_points,a.published,s.answer,s.submitted_at
 FROM assessment.assignments a
 LEFT JOIN identity.principals p ON p.active AND p.issuer=p_issuer AND p.subject=p_subject
 LEFT JOIN assessment.submissions s ON p_role='student' AND s.assignment_id=a.id AND s.principal_id=p.id
 WHERE a.class_id=p_class AND a.module_id=p_module AND (p_role='lecturer' OR a.published)
 AND EXISTS(SELECT 1 FROM learning.resolve_my_modules(p_issuer,p_subject,p_role) m WHERE m.class_id=p_class AND m.module_id=p_module)
 ORDER BY a.due_at,a.id;
$$;
CREATE FUNCTION assessment.submit_assignment(p_issuer text,p_subject text,p_assignment bigint,p_answer text)
RETURNS timestamptz LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE a assessment.assignments%ROWTYPE; actor uuid; submitted timestamptz;
BEGIN
 SELECT * INTO a FROM assessment.assignments WHERE id=p_assignment FOR SHARE;
 SELECT p.id INTO actor FROM identity.principals p WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject;
 IF a.id IS NULL OR actor IS NULL OR NOT a.published OR NOT EXISTS(SELECT 1 FROM learning.resolve_my_modules(p_issuer,p_subject,'student') m WHERE m.class_id=a.class_id AND m.module_id=a.module_id) THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF clock_timestamp()>=a.due_at THEN RAISE EXCEPTION 'Deadline passed' USING ERRCODE='22023'; END IF;
 INSERT INTO assessment.submissions(assignment_id,principal_id,answer) VALUES(a.id,actor,p_answer) RETURNING submitted_at INTO submitted;
 RETURN submitted;
END;
$$;
-- Role-specific list wrappers prevent a student connection from selecting lecturer drafts.
CREATE FUNCTION assessment.student_assignments(text,text,uuid,bigint)
RETURNS TABLE(assignment_id bigint,title text,instructions text,due_at timestamptz,max_points integer,published boolean,answer text,submitted_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$ SELECT * FROM assessment.list_assignments($1,$2,'student',$3,$4) $$;
CREATE FUNCTION assessment.lecturer_assignments(text,text,uuid,bigint)
RETURNS TABLE(assignment_id bigint,title text,instructions text,due_at timestamptz,max_points integer,published boolean,answer text,submitted_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$ SELECT * FROM assessment.list_assignments($1,$2,'lecturer',$3,$4) $$;
REVOKE ALL ON FUNCTION assessment.list_assignments(text,text,text,uuid,bigint),assessment.student_assignments(text,text,uuid,bigint),assessment.lecturer_assignments(text,text,uuid,bigint),assessment.create_assignment(text,text,uuid,bigint,text,text,timestamptz,integer,boolean),assessment.submit_assignment(text,text,bigint,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION assessment.student_assignments(text,text,uuid,bigint),assessment.submit_assignment(text,text,bigint,text) TO prolearn_assignment_student;
GRANT EXECUTE ON FUNCTION assessment.lecturer_assignments(text,text,uuid,bigint),assessment.create_assignment(text,text,uuid,bigint,text,text,timestamptz,integer,boolean) TO prolearn_assignment_lecturer;
COMMIT;
