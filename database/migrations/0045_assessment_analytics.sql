BEGIN;
CREATE FUNCTION assessment.module_performance(p_issuer text,p_subject text,p_class uuid,p_module bigint)
RETURNS TABLE(assignment_id bigint,title text,roster_count integer,submitted integer,missing integer,unmarked integer,draft_marked integer,released integer,average_percent numeric,lowest_percent numeric,highest_percent numeric,band_0_49 integer,band_50_69 integer,band_70_84 integer,band_85_100 integer)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NOT EXISTS(SELECT 1 FROM learning.resolve_my_modules(p_issuer,p_subject,'lecturer') m WHERE m.class_id=p_class AND m.module_id=p_module) THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 RETURN QUERY
 WITH eligible AS (
  SELECT DISTINCT s.principal_id FROM teaching.roster r
  JOIN teaching.classes c ON c.id=r.class_id
  JOIN student_records.enrolments e ON e.id=r.enrolment_id AND e.status='active' AND e.programme_id=c.programme_id
  JOIN student_records.students s ON s.id=e.student_id
  JOIN identity.principals p ON p.id=s.principal_id AND p.active
  WHERE r.class_id=p_class AND EXISTS(SELECT 1 FROM identity.role_assignments ra WHERE ra.principal_id=p.id AND ra.role='student')
 ), per_student AS (
  SELECT a.id,a.title,a.due_at,e.principal_id,s.assignment_id AS submission,g.assignment_id AS marked,g.released_at,
   CASE WHEN g.released_at IS NOT NULL THEN 100.0*g.points/a.max_points END AS pct
  FROM assessment.assignments a LEFT JOIN eligible e ON true
  LEFT JOIN assessment.submissions s ON s.assignment_id=a.id AND s.principal_id=e.principal_id
  LEFT JOIN assessment.assignment_grades g ON g.assignment_id=s.assignment_id AND g.principal_id=s.principal_id
  WHERE a.class_id=p_class AND a.module_id=p_module AND a.published
 )
 SELECT x.id,x.title,count(x.principal_id)::integer,count(x.submission)::integer,
 count(x.principal_id) FILTER(WHERE x.submission IS NULL AND x.due_at<=CURRENT_TIMESTAMP)::integer,
 count(x.submission) FILTER(WHERE x.marked IS NULL)::integer,
 count(x.marked) FILTER(WHERE x.released_at IS NULL)::integer,
 count(x.released_at)::integer,round(avg(x.pct),2),round(min(x.pct),2),round(max(x.pct),2),
 count(*) FILTER(WHERE x.pct<50)::integer,count(*) FILTER(WHERE x.pct>=50 AND x.pct<70)::integer,
 count(*) FILTER(WHERE x.pct>=70 AND x.pct<85)::integer,count(*) FILTER(WHERE x.pct>=85)::integer
 FROM per_student x GROUP BY x.id,x.title,x.due_at ORDER BY x.due_at,x.id;
END;
$$;
REVOKE ALL ON FUNCTION assessment.module_performance(text,text,uuid,bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION assessment.module_performance(text,text,uuid,bigint) TO prolearn_assignment_lecturer;
COMMIT;
