# Business Rules – Language Examination Platform

## 1. Purpose and scope

The platform manages English and French examinations. It supports examination creation, assignment, student attempts, timed sections, automatic and manual evaluation, and CEFR proficiency reporting.

This document records the known functional rules. If a rule is not explicitly established here or in the implementation, treat it as an open question rather than inventing behavior.

## 2. User roles

Institution and global platform roles are separate:

- `student`: takes assigned examinations and views permitted results.
- `teacher`: creates/manages examinations and groups as authorized, and reviews open-response answers.
- `admin`: manages users and administrative operations within one institution.
- `super_admin`: manages institutions, shared platform resources, and other
  global administrators.

Authorization must be enforced by the backend. Hiding a frontend button or route is not authorization.

A user's role and identity must come from the authenticated session/token, not from a client-supplied role or user ID.

## 3. Academic organization

- The platform is multi-tenant. Careers, groups, examinations and assignments
  belong to one institution; users may belong to multiple institutions, with a
  separate `student`, `teacher` or `admin` role in each.
- Every authenticated institutional operation requires `X-Institution-Id`.
  The backend resolves the caller's membership and role from the database for
  every request; client-supplied roles are not authoritative.
- `user_institutions.role` is the authoritative institutional role.
- Teachers and administrators may invite students, teachers, and
  administrators to their active institution. A teacher-created account does
  not gain a global role.
- Only a `super_admin` may invite another `super_admin`.
- Invited users receive a one-time email link that expires after 24 hours.
  Until the invitee sets a password, no account or membership is created.
  Academic details are read-only during activation; corrections must be
  requested from the issuing institution.
- The database migration assigns existing data to `initial-institution`.
  Additional memberships must be explicitly provisioned by an authorized
  operator.
- A career can contain groups and users.
- A group is associated with a career.
- `group_users` links users to groups.
- A student may be eligible for an examination through a group, individual assignment, career assignment, or institution-wide assignment.
- Career enrollment is stored on the user's institution membership.
  Deleting a career affects that membership, groups and career assignments;
  check the configured constraints and impact before performing destructive
  operations.

## 4. Examination definitions

An examination (`exams`) has a title, language, optional type, owning teacher, active status, and a JSONB `sections` configuration.

The known section identifiers are:

| Section | Name | Skill | Answer style |
|---|---|---|---|
| 1 | Listening | Listening comprehension | Typically multiple choice |
| 2 | Grammar | Grammar | Typically multiple choice |
| 3 | Writing | Written production | Open text |
| 4 | Speaking | Spoken production | Audio recording |
| 5 | Reading | Reading comprehension | Typically multiple choice |

The section configuration controls the number of questions and time limit for each section. Verify the exact JSON structure in the current implementation before changing it; do not assume a new schema for `sections`.

An inactive examination should not be made available for new assignment/attempt workflows unless the existing application explicitly allows it.

## 5. Examination assignment

The `group_exams` table supports four assignment types:

- `group`: assigned to one group; `group_id` is required.
- `student`: assigned to one student; `user_id` is required.
- `career`: assigned to one career; `career_id` is required.
- `global`: available globally; all three target columns must be `NULL`.

The database CHECK constraint enforces the target-column combination.

Each assignment references one examination and can define:
- `available_from`: when the assignment becomes available.
- `available_until`: optional end of availability.
- `max_attempts`: maximum number of attempts.

The server must verify eligibility and availability before starting an attempt and when serving protected attempt operations. Do not rely only on whether an assignment appears in the frontend list.

### Student eligibility

A student is eligible when at least one applicable condition is true:

- The assignment is `group` and the student belongs to the assigned group.
- The assignment is `student` and the target user is that student.
- The assignment is `career` and the student's career matches the assignment career.
- The assignment is `global`.

The student must still satisfy assignment availability and attempt rules.

## 6. Attempts

An `exam_attempts` record represents a student's execution of an assigned examination.

Known rules:
- An attempt belongs to one `group_exam` and one student.
- The server must verify that the authenticated student owns the attempt before allowing student operations.
- `is_completed = false` represents an active/incomplete attempt.
- The application intends to prevent more than one active attempt for the same student and assignment.
- The number of attempts must not exceed `group_exams.max_attempts`.
- A completed attempt should have a completion timestamp according to the application's completion workflow.

### Important schema decision to verify

The supplied schema contains both:
- `UNIQUE (group_exam_id, student_id)` on `exam_attempts`; and
- a partial unique index on the same columns where `is_completed = FALSE`.

The table-level UNIQUE constraint prevents multiple attempts even after earlier attempts are completed. If multiple completed attempts are intended, remove that table-level UNIQUE constraint and retain the partial unique index. Do not make this migration without confirming the intended retry policy and checking existing data.

The schema's `max_attempts` field suggests repeat attempts may be supported, but the actual behavior must be aligned across schema, service logic, and API.

## 7. Sections and timing

Each attempt is divided into independently tracked sections in `exam_attempt_sections`.

A section stores:
- section number;
- allowed time (`time_limit`);
- start timestamp;
- expiration timestamp (`finish_limit`);
- completion status;
- question count;
- score.

Rules:
- Each attempt may have at most one record per section.
- The server determines section start and expiration times.
- The backend must reject answers submitted after the applicable `finish_limit`.
- The frontend countdown is informational only and is not a security control.
- The server determines which section is next and must not allow a student to skip required incomplete sections.
- Completed sections must not accept further answers unless an explicitly documented correction/review workflow permits it.
- Expiration and completion logic must be consistent if a request is retried or arrives more than once.

The exact section progression order and whether a student may revisit a completed section must follow the existing service implementation. Do not assume revisiting is allowed.

## 8. Questions and answer types

Questions belong to a language and may reference a resource.

Question options belong to a question. `is_correct` is internal evaluation data.

Known answer forms:
- Multiple choice: an `option_id`.
- Writing: `answer_text`.
- Speaking: `answer_url` referencing an uploaded audio answer.

The backend must validate that the answer form matches the question type.

Do not accept an option ID for an open-response question. Do not accept text/audio fields for a multiple-choice question unless the question type explicitly supports them.

Do not accept conflicting answer payloads (for example, both `option_id` and `answer_text`) unless a question type explicitly defines that combination.

The server must verify that:
- the question belongs to the current attempt's selected questions;
- the attempt belongs to the authenticated student;
- the section is active and not expired;
- the question has not already been answered, unless the product explicitly supports answer updates.

## 9. Question selection and ordering

`exam_questions` associates selected questions with an examination attempt and stores their order and points.

The attempt's question set should be treated as its assigned snapshot. Do not silently replace or reshuffle questions after the attempt has begun unless the product explicitly requires that behavior.

When retrieving questions, return only information the current user is allowed to see. In particular, never expose correct-option flags or answer keys to a student before evaluation is permitted.

## 10. Resources and audio

Resources may contain URLs, reading text, titles, language, and section information.

The system uses resources such as audio, reading passages, and images.

`exam_attempt_resources.plays` tracks how many times a resource has been played for an attempt. If playback limits are enforced, the server must check and increment this value atomically to avoid concurrent requests bypassing the limit.

Speaking recordings are student-submitted files and must be handled separately from source exercise audio.

For audio uploads:
- validate MIME type and file extension;
- enforce a reasonable file-size limit;
- generate safe server-side filenames;
- do not trust the original filename;
- associate the file with the correct answer and attempt;
- prevent one student from attaching or reading another student's recording;
- clean up orphaned files when an answer or attempt is permanently removed, according to retention policy.

The exact allowed formats, size limit, storage path, and playback limits must come from the current upload configuration. Do not invent them.

## 11. Evaluation

### Automatic evaluation
Multiple-choice questions can be evaluated using the correct option stored in `question_options.is_correct`.

The server calculates scores. Never trust a score or correctness value sent by the frontend.

### Manual evaluation
Writing and Speaking require review by an authorized teacher or administrator.

`exam_answers.review_status` uses:
- `pending`
- `reviewed`

The answer stores a numeric score (`NUMERIC(5,2)`), reviewer, and review timestamp.

Rules:
- Only authorized reviewers may grade an answer.
- A reviewer must not be allowed to change another student's unrelated answer.
- The server validates the score range and applicable rubric. The known UI grading scale is 1–10, but verify whether the database/service expects that scale directly or converts it to points/percentage.
- Mark an answer as reviewed only as part of a successful review operation.
- Record who reviewed it and when.
- Recalculate affected section and final results when required by the established scoring workflow.

Do not assume that a pending answer has a zero score; pending means it has not yet been reviewed.

## 12. Scores and CEFR levels

The platform stores:
- an overall attempt score;
- section scores;
- section levels;
- English and French levels on the user record;
- language-specific CEFR ranges in `cefr_levels`.

The known percentage bands are:

| CEFR level | Percentage |
|---|---:|
| Pre-A1 | 0–19 |
| A1 | 20–39 |
| A2 | 40–54 |
| B1 | 55–69 |
| B2 | 70–84 |
| C1 | 85–94 |
| C2 | 95–100 |

The current membership-level validation supports A1 through C2. Pre-A1 storage
requires an explicit validation/schema change if the product needs it.

The `cefr_levels` table requires a `language` value. Seed data must include the intended language rows. The provided INSERT without `language` is incomplete for this schema.

Use the correct language's CEFR records when determining a level. Do not infer a language from the student's current level.

Student-level charts report only aggregate counts from current
`user_institutions.en_level` and `user_institutions.fr_level` values, not
historical examination results or individual student records, and include
active memberships only. Administrators may filter by one group, one career,
or both; when both are supplied, the group must belong to the selected career
and only students in that group are included. A group and career that do not
match are rejected. Teachers may query all active students in groups where
their `group_users` membership role is `teacher`, or filter to one such group,
and cannot filter by career. Distributions are reported separately for English
and French; missing levels count as unassigned, and per-group breakdowns are
limited to groups in the requested data scope.

The precise aggregation formula for combining section scores into an overall score is not fully specified here. Inspect the scoring service before modifying it; do not invent weights or averages.

## 13. Pagination and list endpoints

List endpoints may support `page` and `itemsPerPage`.

Known pagination conventions:
- page starts at 1;
- items per page defaults to 10;
- items per page is capped at 100 in the shared helper;
- `offset = (page - 1) * itemsPerPage`;
- responses include `data`, `page`, `itemsPerPage`, `totalItems`, `totalPages`, `hasNextPage`, and `hasPreviousPage`.

Use a stable `ORDER BY` for paginated SQL. The count query must apply the same filters as the data query. Avoid returning duplicate logical records when joins are one-to-many; use the correct DISTINCT/count strategy.

## 14. API and data exposure

- Return only fields required by the caller.
- Never return password hashes.
- Do not expose correct answers to students while an examination is in progress.
- Do not let clients set protected fields such as role, reviewer ID, score, completion status, or ownership unless the operation explicitly authorizes it.
- Use consistent response DTOs and avoid returning raw database rows.
- Preserve existing API response contracts unless a change is explicitly requested.

## 15. Open decisions – confirm before changing

The following details must be verified in code or confirmed with the project owner before Copilot changes them:

1. Whether students may take multiple attempts after completing a previous attempt.
2. Exact JSON structure of `exams.sections`.
3. Exact section navigation/revisit policy.
4. Exact score aggregation and weighting formula.
5. Whether the manual 1–10 grade is stored directly or converted.
6. Maximum audio duration and file-size limits.
7. Resource playback limits and enforcement.
8. Whether answers can be edited before a section expires.
9. Whether Pre-A1 must be stored in institution membership proficiency levels.
10. Whether `available_from` and `available_until` are interpreted in a specific timezone.
