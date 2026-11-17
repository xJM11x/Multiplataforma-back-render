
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

### careers
Stores academic careers.

Fields:
- id: Primary key.
- name: Unique career name.
- is_active: Career status.

### users
Stores students, teachers and administrators.

Fields:
- id: Primary key.
- plate: Unique student identifier, nullable.
- name: First name.
- last_name: Last name.
- email: Unique email.
- career_id: Foreign key to careers, nullable.
- password: Hashed password.
- role: student, teacher or admin.
- is_active: Account status.
- en_level: English proficiency level.
- fr_level: French proficiency level.
- created_at: Account creation timestamp.

### groups
Stores academic groups.

Fields:
- id: Primary key.
- name: Unique group name.
- career_id: Foreign key to careers.

### group_users
Many-to-many relationship between users and groups.

Fields:
- group_id: Foreign key to groups.
- user_id: Foreign key to users.
- role: Group membership role.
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

The sections field stores the configuration of each examination section, including its question count and time limit.

### group_exams
Stores examination assignments.

Fields:
- id: Primary key.
- group_id: Target group, nullable.
- user_id: Target student, nullable.
- career_id: Target career, nullable.
- exam_id: Foreign key to exams.
- available_from: Availability start.
- available_until: Availability end.
- max_attempts: Maximum allowed attempts.
- assignment_type: Assignment modality.

Assignment types:
- group: Assigned to a group.
- student: Assigned to an individual student.
- career: Assigned to a career.
- global: Assigned to all eligible students.

The check_assignment_target constraint ensures that only the corresponding assignment field is populated.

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

- Students can only access examinations assigned to them through their group, individual assignment, career or global assignment.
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
