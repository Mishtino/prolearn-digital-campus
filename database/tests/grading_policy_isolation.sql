SELECT
 NOT has_table_privilege('prolearn_assignment_student','academic.grading_policies','SELECT,INSERT,UPDATE,DELETE') AS students_cannot_edit_grading_policy,
 NOT has_table_privilege('prolearn_assignment_lecturer','academic.grading_bands','SELECT,INSERT,UPDATE,DELETE') AS lecturers_cannot_edit_grading_bands,
 has_function_privilege('prolearn_academic_policy_admin','academic.create_grading_policy(text,text,bigint,text,date)','EXECUTE') AS policy_creation_enabled,
 has_function_privilege('prolearn_academic_policy_admin','academic.set_grading_band(text,text,bigint,numeric,numeric,text,numeric,boolean)','EXECUTE') AS band_configuration_enabled,
 has_function_privilege('prolearn_academic_policy_admin','academic.activate_grading_policy(text,text,bigint)','EXECUTE') AS policy_activation_enabled,
 NOT has_function_privilege('prolearn_assignment_lecturer','academic.activate_grading_policy(text,text,bigint)','EXECUTE') AS lecturers_cannot_activate_policy;
