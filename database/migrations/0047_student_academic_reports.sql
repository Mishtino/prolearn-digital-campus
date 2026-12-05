BEGIN;
CREATE FUNCTION assessment.my_academic_report(p_issuer text,p_subject text)
RETURNS TABLE(class_id uuid,class_code text,module_id bigint,module_code text,module_title text,assignment_id bigint,assignment_title text,points integer,max_points integer,released_at timestamptz)
LANGUAGE sql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
 SELECT m.class_id,c.code,m.module_id,m.code,m.title,a.id,a.title,g.points,a.max_points,g.released_at
 FROM learning.resolve_my_modules(p_issuer,p_subject,'student') m
 JOIN teaching.classes c ON c.id=m.class_id
 JOIN assessment.assignments a ON a.class_id=m.class_id AND a.module_id=m.module_id AND a.published
 JOIN assessment.assignment_grades g ON g.assignment_id=a.id AND g.released_at IS NOT NULL
 JOIN identity.principals p ON p.id=g.principal_id AND p.active AND p.issuer=p_issuer AND p.subject=p_subject
 ORDER BY m.code,c.code,a.due_at,a.id;
$$;
REVOKE ALL ON FUNCTION assessment.my_academic_report(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION assessment.my_academic_report(text,text) TO prolearn_assignment_student;
COMMIT;
