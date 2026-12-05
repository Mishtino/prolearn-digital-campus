# Architecture and delivery gates

Prolearn owns institutional infrastructure; Vortex provides development services subject to an agreement. Separate credentials, database, environments and access from other products.

## Planned modules
Public website and CMS; admissions; student records; programme and curriculum versioning; registration; timetabling; LMS; examinations and moderation; certification; finance and procurement; HR; library; campus services; research; governance; communications and alumni.

## Design
Next.js frontend; planned FastAPI backend; dedicated PostgreSQL and Supabase Auth subject to account readiness. Server-side authorization, least privilege, private storage, explicit audit events, MFA for privileged roles. No client-only access checks. Financial ledger uses balanced entries and idempotent posting; corrections through reversal. Academic results require approval before release. Developer access is scoped and audited.

## Release gates
1. Public website: responsive navigation, accessibility, accurate pre-launch wording.
2. Identity: deny-by-default authorization, role matrix, session tests, isolation tests.
3. Admissions: draft applications, verified documents, explicit approval transitions, enrolment transaction.
4. Academic records and LMS: versioned curriculum, grade approval, access checks.
5. Finance: decimal arithmetic, reconciliation, refund controls, payment sandbox tests.
6. Remaining modules and integrated recovery/security testing.

No real student data before privacy assessment, institutional approvals, verified backups and penetration testing. No production deployment without approval.
