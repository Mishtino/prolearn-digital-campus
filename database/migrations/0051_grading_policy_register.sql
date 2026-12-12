BEGIN;
CREATE FUNCTION academic.admin_grading_policies(p_issuer text,p_subject text)
RETURNS TABLE(programme_id bigint,programme_title text,policy_id bigint,version integer,policy_name text,effective_from date,status text,approved_at timestamptz,bands jsonb)
LANGUAGE plpgsql STABLE SECURITY DEFINER SET search_path=pg_catalog AS $$
BEGIN
 IF NOT EXISTS (
  SELECT 1 FROM identity.principals p JOIN identity.role_assignments r ON r.principal_id=p.id
  WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject AND r.role IN ('administrator','registrar')
 ) THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 RETURN QUERY
 SELECT pr.id,pr.title,gp.id,gp.version,gp.name,gp.effective_from,gp.status,gp.approved_at,
  COALESCE((SELECT jsonb_agg(jsonb_build_object('minPercent',gb.min_percent,'maxPercent',gb.max_percent,'gradeLabel',gb.grade_label,'gradePoints',gb.grade_points,'isPass',gb.is_pass) ORDER BY gb.min_percent)
   FROM academic.grading_bands gb WHERE gb.policy_id=gp.id),'[]'::jsonb)
 FROM academic.programmes pr LEFT JOIN academic.grading_policies gp ON gp.programme_id=pr.id
 ORDER BY pr.title,gp.version DESC NULLS LAST;
END;
$$;
REVOKE ALL ON FUNCTION academic.admin_grading_policies(text,text) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION academic.admin_grading_policies(text,text) TO prolearn_academic_policy_admin;
COMMIT;
