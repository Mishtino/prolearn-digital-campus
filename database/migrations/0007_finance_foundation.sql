-- Draft fee schedules and charge records only; no payment processing.
BEGIN;
CREATE SCHEMA finance;
REVOKE ALL ON SCHEMA finance FROM PUBLIC;
CREATE TABLE finance.fee_schedules (id bigint GENERATED ALWAYS AS IDENTITY PRIMARY KEY, programme_id bigint NOT NULL REFERENCES academic.programmes(id), cycle_id bigint NOT NULL REFERENCES admissions.cycles(id), currency text NOT NULL CHECK(currency IN ('USD','ZWG')), amount_minor bigint NOT NULL CHECK(amount_minor BETWEEN 0 AND 100000000000), status text NOT NULL DEFAULT 'draft' CHECK(status IN ('draft','approved','retired')), UNIQUE(programme_id,cycle_id,currency));
CREATE TABLE finance.student_charges (id uuid PRIMARY KEY DEFAULT gen_random_uuid(), enrolment_id uuid NOT NULL REFERENCES student_records.enrolments(id), fee_schedule_id bigint NOT NULL REFERENCES finance.fee_schedules(id), amount_minor bigint NOT NULL CHECK(amount_minor BETWEEN 0 AND 100000000000), currency text NOT NULL CHECK(currency IN ('USD','ZWG')), created_at timestamptz NOT NULL DEFAULT now(), UNIQUE(enrolment_id,fee_schedule_id));
ALTER TABLE finance.fee_schedules ENABLE ROW LEVEL SECURITY;
ALTER TABLE finance.student_charges ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON ALL TABLES IN SCHEMA finance FROM PUBLIC;
COMMIT;
