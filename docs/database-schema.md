
# Database Schema – Language Examination Platform

## General information

Database engine: PostgreSQL.

The database manages:
- Users and roles.
- Careers and academic groups.
- Language examinations.
- Questions and answer options.
- Examination assignments.
- Student examination attempts.
- Student answers and manual evaluations.
- Examination sections and time limits.
- Learning resources.
- CEFR language proficiency levels.

## 1. Users and academic organization

### institutions
Stores the tenant organizations.

Fields:
- id: Primary key.
- slug: Unique stable identifier.
- name: Institution name.
- created_at: Creation timestamp.

### user_institutions
Many-to-many membership and institution-scoped authorization.

Fields:
- user_id: Foreign key to users.
- institution_id: Foreign key to institutions.
- role: student, teacher or admin within that institution.
- career_id: Optional career for this user in this institution.
- en_level: English proficiency level for this institution.
- fr_level: French proficiency level for this institution.
- is_active: Membership status in this institution.
- joined_at: Membership timestamp.

Primary key: (user_id, institution_id).

`user_institutions.role` is the authoritative role for each institution. A
user may therefore be a student in one institution and an administrator in
another. Global platform capabilities are stored separately in
`user_global_roles`; `super_admin` grants platform-wide administration,
including management of institutions and the shared question/resource bank.
It can also access active institutions without a separate membership.

### careers
Stores academic careers.

Fields:
- id: Primary key.
- name: Unique career name.
- is_active: Career status.
- institution_id: Owning institution.

### users
Stores account identity and credentials. It does not store an institutional
role, career, or platform role.

Fields:
- id: Primary key.
- plate: Unique student identifier, nullable.
- name: First name.
- last_name: Last name.
- email: Unique email.
- password: Hashed password.
- is_active: Account status.
- created_at: Account creation timestamp.

### user_global_roles
Stores platform-wide capabilities independently from institution memberships.

Fields:
- user_id: Foreign key to users.
- role: Platform role; currently `super_admin`.
- created_at: Grant timestamp.

Primary key: (user_id, role).

Career and language proficiency are stored on `user_institutions`, since they
may differ between institutions.
The role-normalization migration also removes legacy copies of the user's
career and proficiency from `users`.

### user_invitations
Stores pending, one-time account activation invitations. Accounts and
institution memberships are created only after the invitee sets a password.

Fields:
- token_hash: SHA-256 hash of the invitation token; the raw token is emailed and
  is not stored.
- email, name, last_name, plate: invited account identity.
- institution_id, role, career_id: institution membership to create on
  activation; student invitations require a student ID and career.
- global_role: currently `super_admin` for platform administrator invitations.
- created_by: inviting account.
- expires_at: token expiration timestamp (24 hours after issue).
- accepted_at: set when the token is successfully redeemed; null while pending.

The invitation check constraint requires either an institution role or a
global role, never both. Pending invitations have unique email addresses.

### refresh_tokens
Stores SHA-256 hashes of active and revoked refresh tokens. Tokens rotate on
every refresh; logout revokes the current token. Expired and old revoked
records are periodically removed during login and refresh.

Fields:
- token_hash: Primary key; hash of the refresh JWT, never the raw token.
- user_id: Foreign key to users, deleted with the account.
- expires_at: Refresh token expiration.
- revoked_at: Revocation timestamp, null while active.
- created_at: Creation timestamp.

### groups
Stores academic groups.

Fields:
- id: Primary key.
- name: Unique group name.
- career_id: Foreign key to careers.
- institution_id: Owning institution.

### group_users
Many-to-many relationship between users and groups.

Fields:
- group_id: Foreign key to groups.
- user_id: Foreign key to users.
- role: Group membership role.
- institution_id: Must match both the group and the user's institution membership.
- joined_at: Membership timestamp.

Primary key: (group_id, user_id).

## 2. Examinations

### exams
Stores examination definitions.

Fields:
- id: Primary key.
- title: Examination title.
- language: Examination language.
- type: Examination type.
- teacher_id: Foreign key to users.
- sections: JSONB configuration of examination sections.
- is_active: Examination status.
- institution_id: Owning institution.

The sections field stores the configuration of each examination section, including its question count and time limit.

### group_exams
Stores examination assignments.

Fields:
- id: Primary key.
- group_id: Target group, nullable.
- user_id: Target student, nullable.
- career_id: Target career, nullable.
- institution_id: Institution containing the assignment.
- exam_id: Foreign key to exams.
- available_from: Availability start.
- available_until: Availability end.
- max_attempts: Maximum allowed attempts.
- assignment_type: Assignment modality.

Assignment types:
- group: Assigned to a group.
- student: Assigned to an individual student.
- career: Assigned to a career.
- global: Assigned to all eligible students in `institution_id`.

The existing check_assignment_target constraint ensures that only the
corresponding group/student/career target field is populated. A global
assignment has all three target fields NULL and must have an institution.
Composite foreign keys keep exam and target records within the assignment's
institution.

## 3. Questions and resources

### resources
Stores resources used by examination questions.

Fields:
- id: Primary key.
- type: Resource type.
- url: Resource URL.
- reading_text: Reading content.
- section: Associated examination section.
- title: Resource title.
- language: Resource language.

### questions
Stores examination questions.

Fields:
- id: Primary key.
- description: Additional description.
- language: Question language.
- question: Question content.
- section: Examination section.
- resource_id: Associated resource, nullable.
- type: Question type.

### question_options
Stores possible answers for multiple-choice questions.

Fields:
- id: Primary key.
- question_id: Foreign key to questions.
- text: Option text.
- img_url: Optional image URL.
- is_correct: Indicates whether the option is correct.

Question types include multiple-choice and open-response questions.

Writing questions use text responses.
Speaking questions use audio recordings.

## 4. Examination attempts

### exam_attempts
Stores each student's examination attempts.

Fields:
- id: Primary key.
- group_exam_id: Foreign key to group_exams.
- student_id: Foreign key to users.
- started_at: Attempt start timestamp.
- finished_at: Attempt completion timestamp.
- score: Final score.
- is_completed: Completion status.
- last_answered: Last answered question reference.
- section_scores: JSONB containing section scores.
- section_levels: JSONB containing section proficiency levels.

An incomplete attempt is considered active.

The unique_active_attempt partial index is intended to prevent multiple active attempts for the same student and assignment.

### exam_questions
Stores the questions selected for each attempt and their order.

Fields:
- exam_id: Examination reference.
- attempt_id: Attempt reference.
- question_id: Question reference.
- sort_order: Question order.
- points: Question score value.

### exam_attempt_sections
Tracks each section's progress and time limits.

Fields:
- id: Primary key.
- attempt_id: Foreign key to exam_attempts.
- section: Section number.
- time_limit: Allowed duration.
- started_at: Section start timestamp.
- finish_limit: Section expiration timestamp.
- is_completed: Section completion status.
- total_questions: Number of questions.
- score: Section score.

Each attempt can have only one record per section.

### exam_attempt_resources
Tracks resource usage during an attempt.

Fields:
- attempt_id: Foreign key to exam_attempts.
- resource_id: Foreign key to resources.
- plays: Number of resource plays.

Primary key: (attempt_id, resource_id).

## 5. Answers and manual evaluation

### exam_answers
Stores student answers.

Fields:
- id: Primary key.
- attempt_id: Foreign key to exam_attempts.
- question_id: Foreign key to questions.
- option_id: Selected option, nullable.
- answer_text: Written answer, nullable.
- answer_url: Audio answer URL, nullable.
- score: Numeric score with two decimal places.
- review_status: pending or reviewed.
- reviewed_at: Review timestamp.
- reviewed_by: Teacher or administrator responsible for the review.

Each question can have only one answer per attempt.

Writing and Speaking answers require manual evaluation.

The review_status field tracks the evaluation status.

## 6. CEFR levels

### cefr_levels
Stores language proficiency score ranges.

Fields:
- id: Primary key.
- level: Pre-A1, A1, A2, B1, B2, C1 or C2.
- min_percentage: Minimum score percentage.
- max_percentage: Maximum score percentage.
- sort_order: Level ordering.
- language: Associated language.

The same CEFR level can exist for different languages.

The language column is required.

## 7. Important business rules

- Every authenticated application request (except login/token verification and
  the membership-list endpoint) must send `X-Institution-Id`. The backend checks
  the caller's `user_institutions` membership and uses that membership's role
  for authorization on every request.
- Students can only access examinations assigned to them through their group,
  individual assignment, career or institution-wide assignment in the active
  institution.
- Careers, groups, examinations and assignments belong to exactly one
  institution. Cross-institution exam and assignment targets are rejected by
  the database constraints.
- New accounts are provisioned through email invitations. Institution
  administrators and teachers may invite students, teachers, and institution
  administrators in their active institution. Only `super_admin` may invite
  another `super_admin`.
- Invitation tokens are single-use, expire after 24 hours, and are stored only
  as SHA-256 hashes. The account and its role/membership are inserted
  transactionally when the invitee sets a password.
- Invited academic details are read-only during activation. Errors must be
  corrected by the institution operator who issued the invitation.
- Only a platform `super_admin` may create/edit shared questions, correct
  options and question resources. This global role does not grant
  institution-scoped privileges.
- Examination availability must be validated using available_from and available_until.
- Students cannot exceed max_attempts.
- Only one active attempt should exist per student and examination assignment.
- Each attempt contains independently managed sections.
- Section expiration must be validated by the backend.
- The frontend timer is not a security mechanism.
- Multiple-choice answers can be automatically evaluated.
- Writing and Speaking answers require manual evaluation.
- Speaking answers are stored as audio files.
- CEFR results must be calculated using the corresponding language ranges.
- Student English and French levels are stored independently.

## 8. SQL development guidelines

- Always use parameterized SQL queries.
- Select only the columns required by the repository use case; avoid `SELECT *` and `RETURNING *`.
- Keep password hashes confined to the credential lookup used for password verification. Profile and token-validation lookups must not select the password column.
- Respect existing foreign keys and constraints.
- Use transactions when multiple related operations must succeed together.
- Avoid unnecessary database queries.
- Normalize list pagination consistently: page starts at 1, the default page size is 10, and the maximum page size is 100. Preserve each endpoint's existing response shape when applying the shared normalization.
- Use indexes for frequently filtered and joined columns.
- Use TIMESTAMPTZ consistently when timezone-aware timestamps are required.
- Preserve existing data and relationships when modifying tables.
- Never assume a column or table exists without checking this schema or the actual migrations.

## 9. Applying the institution migrations

Apply `src/db/migrations/001_institutions_and_super_admin.sql` once, with a
database owner account, after taking a backup. It creates the initial
`initial-institution` and associates all pre-existing careers, groups,
examinations, assignments and users with it. Review the migration against the
actual production schema before running it; it has not been run against the
configured database from this workspace.

After `001`, apply
`src/db/migrations/002_normalize_user_roles.sql`. It transfers existing
`users.global_role` values to `user_global_roles` and removes the legacy
`users.role`, `users.career_id`, `users.global_role`, `users.en_level` and
`users.fr_level` columns. Their institution-scoped values are read from
`user_institutions`. The backend release using this normalized schema requires
this migration. Apply it during a coordinated deployment window: do not run it
while an older backend instance that still selects those columns is serving
requests. Back up the database and test both migrations on a copy first.

After `002` and `003`, apply
`src/db/migrations/004_user_invitations.sql` to create the account invitation
table and its pending-email uniqueness constraint. Apply
`src/db/migrations/005_refresh_tokens.sql` to enable persisted refresh-token
rotation and revocation. Migrations are not applied automatically by the
server.

Grant the global question-bank role only to a specifically approved account:

```sql
INSERT INTO user_global_roles (user_id, role)
SELECT id, 'super_admin'
FROM users
WHERE email = 'approved-account@example.com'
ON CONFLICT (user_id, role) DO NOTHING;
```

Institution membership roles are managed in `user_institutions`; do not grant
membership based on a client-supplied role. New users receive their initial
institutional role in `user_institutions`, never in `users`. Requests select their active
institution with the `X-Institution-Id` header, and the server validates that
membership before processing them.

## 10. Connecting the application

For local development, copy `.envExample` to `.env` in the backend directory
and set the PostgreSQL credentials, JWT secrets, and `PORT`. Do not commit
`.env` or send database passwords in chat. Start the API with `npm run dev`;
`npm start` runs it without the development watcher.

To run the backend in Docker, build from the backend directory and provide its
runtime settings with an environment file:

```sh
docker build -t multiplataforma-backend .
docker run --rm --env-file .env -p 5000:5000 \
  -v backend-audios:/app/src/audios \
  -v backend-audio-answers:/app/src/audiosAnswers \
  multiplataforma-backend
```

The named volumes preserve uploaded audio files across container replacements.
Set `DB_HOST` in `.env` to a hostname reachable from the container: use the
database service name when containers share a Docker network, or
`host.docker.internal` when the database runs on the Docker host. Do not use
`localhost` for a database outside this container.

Set `FRONTEND_ORIGINS` in the Render service to the comma-separated browser
origins that may call the API (for example,
`https://multiplataforma-front-vercel.vercel.app`). The default allowlist
includes this production origin and `http://localhost:5173`. In the frontend, set
`VITE_API_URL` to the API base URL including `/api` (for example,
`http://localhost:5000/api`). The frontend uses this base URL for API requests
and audio URLs.

For a frontend hosted on a different site over HTTPS, production defaults to
`COOKIE_SAME_SITE=none` and `COOKIE_SECURE=true`; the browser requires secure
cookies for cross-site authentication. If either variable is set explicitly in
the Render service, use those values. For local HTTP development, keep
`COOKIE_SAME_SITE=lax` and `COOKIE_SECURE=false`.

To send invitations, configure `FRONTEND_URL` and SMTP settings
(`SMTP_HOST`, `SMTP_PORT`, `SMTP_FROM`, and optionally `SMTP_USER`,
`SMTP_PASSWORD`, and `SMTP_SECURE`) in the backend environment. Invitation
requests return an error if mail delivery is not configured or fails; the
unusable token is removed. Use the actual public frontend URL in production.

Before starting the application against a database, take a backup, verify the
existing schema, and apply the institution migration once. The migration is
not applied automatically by the server.
