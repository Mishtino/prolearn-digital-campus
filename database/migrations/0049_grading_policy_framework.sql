BEGIN;

-- Institutional grading rules are configured explicitly; no default pass mark,
-- grade scale, or GPA conversion is assumed.
CREATE TABLE academic.grading_policies (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 programme_id bigint NOT NULL REFERENCES academic.programmes(id),
 version integer NOT NULL CHECK(version>0),
 name text NOT NULL CHECK(length(trim(name)) BETWEEN 1 AND 160),
 effective_from date NOT NULL,
 status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','active','retired')),
 created_by uuid NOT NULL REFERENCES identity.principals(id),
 created_at timestamptz NOT NULL DEFAULT clock_timestamp(),
 approved_by uuid REFERENCES identity.principals(id),
 approved_at timestamptz,
 UNIQUE(programme_id,version),
 CHECK((status='draft' AND approved_by IS NULL AND approved_at IS NULL) OR (status IN ('active','retired') AND approved_by IS NOT NULL AND approved_at IS NOT NULL))
);
CREATE UNIQUE INDEX one_active_grading_policy_per_programme
 ON academic.grading_policies(programme_id) WHERE status='active';

CREATE TABLE academic.grading_bands (
 id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
 policy_id bigint NOT NULL REFERENCES academic.grading_policies(id) ON DELETE CASCADE,
 min_percent numeric(5,2) NOT NULL CHECK(min_percent>=0 AND min_percent<100),
 max_percent numeric(5,2) NOT NULL CHECK(max_percent>0 AND max_percent<=100 AND max_percent>min_percent),
 grade_label text NOT NULL CHECK(length(trim(grade_label)) BETWEEN 1 AND 24),
 grade_points numeric(5,2) NOT NULL CHECK(grade_points>=0 AND grade_points<=100),
 is_pass boolean NOT NULL,
 UNIQUE(policy_id,grade_label),
 UNIQUE(policy_id,min_percent)
);
ALTER TABLE academic.grading_policies ENABLE ROW LEVEL SECURITY;
ALTER TABLE academic.grading_bands ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON academic.grading_policies,academic.grading_bands FROM PUBLIC;

CREATE ROLE prolearn_academic_policy_admin NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
GRANT USAGE ON SCHEMA academic TO prolearn_academic_policy_admin;

CREATE FUNCTION academic.create_grading_policy(p_issuer text,p_subject text,p_programme bigint,p_name text,p_effective_from date)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE actor uuid; next_version integer; new_id bigint;
BEGIN
 SELECT p.id INTO actor FROM identity.principals p
 WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject
 AND EXISTS(SELECT 1 FROM identity.role_assignments r WHERE r.principal_id=p.id AND r.role IN ('administrator','registrar'));
 IF actor IS NULL THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 IF p_programme IS NULL OR NOT EXISTS(SELECT 1 FROM academic.programmes p WHERE p.id=p_programme)
 OR p_name IS NULL OR length(trim(p_name)) NOT BETWEEN 1 AND 160 OR p_effective_from IS NULL THEN
  RAISE EXCEPTION 'Invalid grading policy' USING ERRCODE='22023';
 END IF;
 PERFORM pg_advisory_xact_lock(p_programme);
 SELECT coalesce(max(version),0)+1 INTO next_version FROM academic.grading_policies WHERE programme_id=p_programme;
 INSERT INTO academic.grading_policies(programme_id,version,name,effective_from,created_by)
 VALUES(p_programme,next_version,trim(p_name),p_effective_from,actor) RETURNING id INTO new_id;
 RETURN new_id;
END;
$$;

CREATE FUNCTION academic.set_grading_band(p_issuer text,p_subject text,p_policy bigint,p_min numeric,p_max numeric,p_label text,p_points numeric,p_is_pass boolean)
RETURNS bigint LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE actor uuid; pol academic.grading_policies%ROWTYPE; new_id bigint;
BEGIN
 SELECT p.id INTO actor FROM identity.principals p
 WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject
 AND EXISTS(SELECT 1 FROM identity.role_assignments r WHERE r.principal_id=p.id AND r.role IN ('administrator','registrar'));
 IF actor IS NULL THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 SELECT * INTO pol FROM academic.grading_policies WHERE id=p_policy FOR UPDATE;
 IF pol.id IS NULL OR pol.status<>'draft' THEN RAISE EXCEPTION 'Policy unavailable or locked' USING ERRCODE='40001'; END IF;
 IF p_min IS NULL OR p_max IS NULL OR p_min<0 OR p_max>100 OR p_min>=p_max
 OR p_label IS NULL OR length(trim(p_label)) NOT BETWEEN 1 AND 24
 OR p_points IS NULL OR p_points<0 OR p_points>100 OR p_is_pass IS NULL THEN
  RAISE EXCEPTION 'Invalid grading band' USING ERRCODE='22023';
 END IF;
 IF EXISTS(SELECT 1 FROM academic.grading_bands b WHERE b.policy_id=p_policy AND b.min_percent<p_max AND p_min<b.max_percent) THEN
  RAISE EXCEPTION 'Grading bands cannot overlap' USING ERRCODE='23P01';
 END IF;
 INSERT INTO academic.grading_bands(policy_id,min_percent,max_percent,grade_label,grade_points,is_pass)
 VALUES(p_policy,p_min,p_max,trim(p_label),p_points,p_is_pass) RETURNING id INTO new_id;
 RETURN new_id;
END;
$$;

CREATE FUNCTION academic.activate_grading_policy(p_issuer text,p_subject text,p_policy bigint)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path=pg_catalog AS $$
DECLARE actor uuid; pol academic.grading_policies%ROWTYPE; band_count integer;
BEGIN
 SELECT p.id INTO actor FROM identity.principals p
 WHERE p.active AND p.issuer=p_issuer AND p.subject=p_subject
 AND EXISTS(SELECT 1 FROM identity.role_assignments r WHERE r.principal_id=p.id AND r.role IN ('administrator','registrar'));
 IF actor IS NULL THEN RAISE EXCEPTION 'Forbidden' USING ERRCODE='42501'; END IF;
 SELECT * INTO pol FROM academic.grading_policies WHERE id=p_policy FOR UPDATE;
 IF pol.id IS NULL OR pol.status<>'draft' THEN RAISE EXCEPTION 'Policy unavailable or locked' USING ERRCODE='40001'; END IF;
 SELECT count(*) INTO band_count FROM academic.grading_bands WHERE policy_id=p_policy;
 IF band_count=0
 OR (SELECT min(min_percent) FROM academic.grading_bands WHERE policy_id=p_policy)<>0
 OR (SELECT max(max_percent) FROM academic.grading_bands WHERE policy_id=p_policy)<>100
 OR EXISTS(
  SELECT 1 FROM (
   SELECT min_percent,lag(max_percent) OVER(ORDER BY min_percent) AS previous_max
   FROM academic.grading_bands WHERE policy_id=p_policy
  ) ordered_bands
  WHERE previous_max IS NOT NULL AND previous_max<>min_percent
 ) THEN
  RAISE EXCEPTION 'Grading bands must cover 0 to 100 without gaps or overlaps' USING ERRCODE='22023';
 END IF;
 IF EXISTS(SELECT 1 FROM academic.grading_policies WHERE programme_id=pol.programme_id AND status='active') THEN
  RAISE EXCEPTION 'An active grading policy already exists for this programme' USING ERRCODE='23505';
 END IF;
 UPDATE academic.grading_policies SET status='active',approved_by=actor,approved_at=clock_timestamp() WHERE id=p_policy;
 RETURN true;
END;
$$;

REVOKE ALL ON FUNCTION academic.create_grading_policy(text,text,bigint,text,date),
 academic.set_grading_band(text,text,bigint,numeric,numeric,text,numeric,boolean),
 academic.activate_grading_policy(text,text,bigint) FROM PUBLIC;
GRANT EXECUTE ON FUNCTION academic.create_grading_policy(text,text,bigint,text,date),
 academic.set_grading_band(text,text,bigint,numeric,numeric,text,numeric,boolean),
 academic.activate_grading_policy(text,text,bigint) TO prolearn_academic_policy_admin;

COMMIT;
