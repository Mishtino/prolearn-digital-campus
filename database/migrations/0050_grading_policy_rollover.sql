BEGIN;

-- Permit controlled policy version rollover without ever leaving two active
-- policies for a programme. The old version is retired in the same transaction.
CREATE OR REPLACE FUNCTION academic.activate_grading_policy(p_issuer text,p_subject text,p_policy bigint)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE
 actor uuid;
 pol academic.grading_policies%ROWTYPE;
 current_policy academic.grading_policies%ROWTYPE;
 band_count integer;
BEGIN
 SELECT p.id INTO actor
 FROM identity.principals p
 WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject
 AND EXISTS (
  SELECT 1 FROM identity.role_assignments r
  WHERE r.principal_id=p.id AND r.role IN ('administrator','registrar')
 );
 IF actor IS NULL THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;

 SELECT * INTO pol FROM academic.grading_policies WHERE id=p_policy FOR UPDATE;
 IF pol.id IS NULL OR pol.status<>'draft' THEN
  RAISE EXCEPTION 'Policy unavailable or locked' USING ERRCODE='40001';
 END IF;

 -- Serialize activation for this programme, including concurrent requests.
 PERFORM pg_advisory_xact_lock(pol.programme_id);

 -- Re-read after acquiring the programme lock.
 SELECT * INTO pol FROM academic.grading_policies WHERE id=p_policy FOR UPDATE;
 IF pol.id IS NULL OR pol.status<>'draft' THEN
  RAISE EXCEPTION 'Policy unavailable or locked' USING ERRCODE='40001';
 END IF;

 SELECT * INTO current_policy
 FROM academic.grading_policies
 WHERE programme_id=pol.programme_id AND status='active'
 FOR UPDATE;

 SELECT count(*) INTO band_count
 FROM academic.grading_bands WHERE policy_id=p_policy;
 IF band_count=0
 OR (SELECT min(min_percent) FROM academic.grading_bands WHERE policy_id=p_policy)<>0
 OR (SELECT max(max_percent) FROM academic.grading_bands WHERE policy_id=p_policy)<>100
 OR EXISTS (
  SELECT 1 FROM (
   SELECT min_percent,lag(max_percent) OVER(ORDER BY min_percent) AS previous_max
   FROM academic.grading_bands WHERE policy_id=p_policy
  ) ordered_bands
  WHERE previous_max IS NOT NULL AND previous_max<>min_percent
 ) THEN
  RAISE EXCEPTION 'Grading bands must cover 0 to 100 without gaps or overlaps'
   USING ERRCODE='22023';
 END IF;

 IF current_policy.id IS NOT NULL THEN
  IF pol.effective_from<current_policy.effective_from THEN
   RAISE EXCEPTION 'New policy effective date cannot precede the active policy'
    USING ERRCODE='22023';
  END IF;
  UPDATE academic.grading_policies
  SET status='retired'
  WHERE id=current_policy.id;
 END IF;

 UPDATE academic.grading_policies
 SET status='active',approved_by=actor,approved_at=clock_timestamp()
 WHERE id=p_policy;
 RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION academic.activate_grading_policy(text,text,bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION academic.activate_grading_policy(text,text,bigint)
 TO prolearn_academic_policy_admin;

COMMIT;
