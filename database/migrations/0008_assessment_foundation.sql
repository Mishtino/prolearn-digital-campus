BEGIN;
CREATE SCHEMA assessment;
REVOKE ALL ON SCHEMA assessment FROM PUBLIC;
CREATE TABLE assessment.assessments (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY,module_id bigint NOT NULL REFERENCES learning.modules(id),title text NOT NULL CHECK(length(trim(title))>0),max_points integer NOT NULL CHECK(max_points>0),status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','published','closed')),UNIQUE(id,max_points,module_id));
CREATE TABLE assessment.results (assessment_id bigint NOT NULL,module_id bigint NOT NULL,max_points integer NOT NULL,enrolment_id uuid NOT NULL REFERENCES student_records.enrolments(id),points integer NOT NULL CHECK(points>=0 AND points<=max_points),recorded_at timestamptz NOT NULL DEFAULT now(),PRIMARY KEY(assessment_id,enrolment_id),FOREIGN KEY(assessment_id,max_points,module_id) REFERENCES assessment.assessments(id,max_points,module_id));
ALTER TABLE assessment.assessments ENABLE ROW LEVEL SECURITY;
ALTER TABLE assessment.results ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA assessment FROM PUBLIC;
COMMIT;
