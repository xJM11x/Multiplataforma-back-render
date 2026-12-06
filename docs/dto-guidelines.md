# DTO Guidelines – Node.js / Express API

## 1. Purpose

DTO means Data Transfer Object. A DTO defines the data shape that crosses an application boundary, especially between the API and the frontend.

In this project, DTOs should:
- define which request fields an endpoint accepts;
- define which response fields the API exposes;
- translate database naming/structure into a stable API contract;
- prevent accidental exposure of internal database columns;
- keep controllers from manually reshaping database rows.

A DTO is not a database model, validation library, repository, or business service.

## 2. Recommended approach

Use plain JavaScript objects and mapping functions. Do not introduce classes just to call an object a DTO.

Recommended distinctions:

- Input DTO: data accepted from a client.
- Output/response DTO: data returned by the API.
- Mapper: converts database/service data into an output DTO.
- Validator: checks untrusted input for required fields, types, formats, and allowed values.

Validation and mapping are separate responsibilities.

## 3. Suggested folder structure

Adapt this to the repository's existing paths; do not move the whole backend just to adopt this structure.

```text
backend/
└── src/
    ├── routes/
    ├── controllers/
    ├── services/
    ├── repositories/
    ├── dtos/
    │   ├── user/
    │   │   ├── user.response.dto.js
    │   │   └── user.mapper.js
    │   ├── exam/
    │   │   ├── exam.response.dto.js
    │   │   ├── exam-list.response.dto.js
    │   │   └── exam.mapper.js
    │   ├── attempt/
    │   │   ├── attempt.response.dto.js
    │   │   └── attempt.mapper.js
    │   └── answer/
    │       ├── answer.input.dto.js
    │       ├── answer.response.dto.js
    │       └── answer.mapper.js
    ├── validators/
    └── middlewares/
```

If the current project does not use `src/`, keep the same logical structure under its existing backend root.

Create DTO files by feature/domain, not one giant `dtos.js` file.

## 4. Naming conventions

Use descriptive names:

- `CreateExamInputDto`
- `UpdateExamInputDto`
- `ExamResponseDto`
- `StudentExamListItemDto`
- `StartAttemptResponseDto`
- `SubmitAnswerInputDto`
- `ReviewAnswerInputDto`

For filenames, use the project's existing convention. A consistent option is:
- `exam.response.dto.js`
- `exam.input.dto.js`
- `exam.mapper.js`

Use camelCase for JavaScript properties. Database columns may remain snake_case inside repository results.

## 5. Responsibilities by layer

### Route
Defines the endpoint and middleware.

### Controller
Reads `req.params`, `req.query`, `req.body`, and authenticated identity. Calls validation/service functions and sends the HTTP response.

### Validator
Checks client input. Rejects invalid or unexpected values according to endpoint policy.

### Service
Applies business rules and coordinates repositories. It must not depend on Express `req` or `res`.

### Repository
Runs parameterized SQL and returns database rows or persistence results. It must not format HTTP responses.

### DTO mapper
Maps internal service/database data into the public API response shape. It must not query the database or make authorization decisions.

## 6. Example: student response DTO

Do not return the complete `users` row. In particular, never expose `password`.

`dtos/user/user.mapper.js`:

```javascript
const toUserResponseDto = (user) => ({
    id: user.id,
    name: user.name,
    lastName: user.last_name,
    email: user.email,
    role: user.role,
    careerId: user.career_id,
    englishLevel: user.en_level,
    frenchLevel: user.fr_level,
    isActive: user.is_active
});

module.exports = { toUserResponseDto };
```

This mapper assumes the repository returns the listed database columns. If a query uses aliases, update the mapper to match the actual query rather than guessing.

## 7. Example: student exam list DTO

A repository query may return columns such as `group_exam_id`, `group_name`, `attempt_id`, and `teacher_name`.

`dtos/exam/exam.mapper.js`:

```javascript
const toStudentExamListItemDto = (row) => ({
    examId: row.id,
    title: row.title,
    language: row.language,
    groupExamId: row.group_exam_id,
    groupName: row.group_name,
    attempt: row.attempt_id
        ? {
            id: row.attempt_id,
            score: row.score,
            isCompleted: row.is_completed,
            lastAnswered: row.last_answered
        }
        : null,
    teacherName: row.teacher_name
});

const toStudentExamListDto = (rows) =>
    rows.map(toStudentExamListItemDto);

module.exports = {
    toStudentExamListItemDto,
    toStudentExamListDto
};
```

Only include fields that the student is allowed to see. Do not add answer keys, correct-option flags, or private teacher/admin fields to student DTOs.

## 8. Example: paginated response DTO

Keep pagination metadata consistent across endpoints.

`dtos/shared/pagination.mapper.js`:

```javascript
const toPaginatedResponseDto = ({
    data,
    page,
    itemsPerPage,
    totalItems,
    totalPages,
    hasNextPage,
    hasPreviousPage
}) => ({
    data,
    pagination: {
        page,
        itemsPerPage,
        totalItems,
        totalPages,
        hasNextPage,
        hasPreviousPage
    }
});

module.exports = { toPaginatedResponseDto };
```

Before adopting this nested `pagination` shape, check existing frontend consumers. If the API currently returns pagination fields at the top level, preserve that contract until the frontend is migrated.

## 9. Example: input DTO and validation

An input DTO documents the accepted shape; it does not make the data trustworthy.

Example conceptual shape for submitting an answer:

```javascript
// SubmitAnswerInputDto
{
    questionId: 123,
    optionId: 456,
    answerText: null
}
```

For a Speaking answer, the uploaded file may be provided through multipart/form-data and handled by upload middleware. Do not pretend a file upload is an ordinary JSON field.

The service must verify the question type and reject incompatible combinations. It must also verify attempt ownership, active section, and deadline.

Do not accept these values from an ordinary student answer request unless a specifically authorized workflow requires them:
- studentId;
- score;
- reviewStatus;
- reviewedBy;
- isCompleted;
- attempt ownership;
- correct answer indicator.

Derive identity from authentication and evaluation state from server-side logic.

## 10. Example flow

A typical read endpoint should follow this flow:

```text
HTTP request
   |
   v
Route + authentication/authorization middleware
   |
   v
Controller
   |
   +--> validate query/params/body
   |
   v
Service
   |
   +--> apply business rules
   |
   v
Repository
   |
   +--> parameterized SQL
   |
   v
Service result
   |
   v
DTO mapper
   |
   v
Controller sends JSON response
```

Example controller:

```javascript
const { toStudentExamListDto } =
    require("../../dtos/exam/exam.mapper");

const getStudentExams = async (req, res, next) => {
    try {
        const { page = 1, itemsPerPage = 10 } = req.query;

        const result = await examService.getAllForStudent({
            studentId: req.user.id,
            page,
            itemsPerPage
        });

        return res.status(200).json({
            success: true,
            data: toStudentExamListDto(result.data),
            page: result.page,
            itemsPerPage: result.itemsPerPage,
            totalItems: result.totalItems,
            totalPages: result.totalPages,
            hasNextPage: result.hasNextPage,
            hasPreviousPage: result.hasPreviousPage
        });
    } catch (error) {
        next(error);
    }
};
```

Adapt `req.user.id` to the actual authentication middleware property used in this repository.

## 11. DTO design rules

1. Use one response DTO per meaningful API use case, not necessarily one per database table.
2. A student list item and an administrator detail view may need different DTOs.
3. Keep nested objects explicit and predictable.
4. Return `null` when the API contract intentionally represents an absent relationship; do not accidentally return `undefined` for inconsistent fields.
5. Convert dates to a consistent representation. Prefer ISO 8601 strings in JSON.
6. Do not perform database queries, file operations, or asynchronous work in DTO mappers.
7. Do not calculate scores or CEFR levels in DTOs. Those are business rules and belong in services/domain logic.
8. Do not put authorization decisions in DTOs.
9. Avoid returning `SELECT *` results.
10. Keep DTOs small and specific to the endpoint's audience.

## 12. Safe integration strategy

Do not rewrite every endpoint at once.

Recommended incremental migration:

1. Inspect current API response shapes and frontend usage.
2. Add DTO mapping to one read-only endpoint, such as the student exam list.
3. Verify that the JSON response remains backward-compatible.
4. Add DTOs to user, group, and exam read endpoints.
5. Add input validation and input DTO conventions to create/update endpoints.
6. Add attempt and answer DTOs, paying special attention to private answer keys and student ownership.
7. Add review DTOs for teacher/admin workflows.
8. Update frontend types/interfaces or API documentation if used.
9. Add tests for mapper output and endpoint response contracts.

## 13. DTO integration in this repository

The backend uses CommonJS and keeps DTO mapper functions under `src/dtos/`, grouped by API domain. Input mappers only select/rename accepted fields; route validation and service business rules remain separate. Response mappers explicitly select public fields and preserve the existing endpoint response shape while each area is migrated.

The initial integration includes user and authentication responses, exam and attempt responses, student exam questions, groups, careers, resources, CEFR levels, questions, and exam-review data. The student question mapper excludes `is_correct` and other grading fields; reviewer question responses retain the grading fields required by teacher workflows.

Two security-related exposure reductions are intentional: user response DTOs never include password hashes, and new access/refresh tokens contain only the authenticated user's `sub` instead of embedding the full database user row. The login and registration JSON response fields remain unchanged.

Not every endpoint has been migrated. New and changed endpoints should add a domain-specific mapper and contract test rather than returning repository rows directly. Existing response keys and pagination metadata should remain unchanged unless an API migration is explicitly coordinated.

The `GET /api/examsData/student-levels` response shape is:

```json
{
  "success": true,
  "summary": {
    "studentCount": 10,
    "english": { "A1": 10, "A2": 0, "B1": 0, "B2": 0, "C1": 0, "C2": 0, "unassigned": 0 },
    "french": { "A1": 0, "A2": 0, "B1": 0, "B2": 0, "C1": 0, "C2": 0, "unassigned": 10 }
  },
  "groupBreakdown": [{
    "groupId": 1,
    "groupName": "Group 1",
    "careerId": 2,
    "careerName": "Engineering",
    "studentCount": 10,
    "english": { "A1": 10, "A2": 0, "B1": 0, "B2": 0, "C1": 0, "C2": 0, "unassigned": 0 },
    "french": { "A1": 0, "A2": 0, "B1": 0, "B2": 0, "C1": 0, "C2": 0, "unassigned": 10 }
  }]
}
```

The endpoint returns aggregate counts only, never individual student records. Its mapper is `src/dtos/exam-data/student-levels.mapper.js`. Missing levels are exposed in `unassigned`, and every supported user CEFR level (`A1`–`C2`) is initialized to zero.

Do not change database schema, endpoint URLs, property names, or business rules merely as a side effect of introducing DTOs.

## 13. Tests

For each mapper, test:
- expected fields are present;
- private/internal fields are absent;
- nullable relationships map consistently;
- numeric values and booleans retain the correct types;
- nested DTOs have the expected shape.

For endpoints, test:
- valid request;
- invalid input;
- unauthorized role;
- resource not owned by the current user;
- empty paginated result;
- pagination metadata;
- no accidental exposure of passwords or correct answers.

## 14. Instructions for Copilot

When asked to integrate DTOs:

- First inspect the existing project structure and API response contracts.
- Do not assume a `src/` directory or authentication property name.
- Do not convert the whole application in one change.
- Start with one endpoint and show the before/after response shape.
- Use plain JavaScript mapper functions unless the project already has a justified DTO class convention.
- Keep SQL in repositories and business logic in services.
- Do not place DTO mapping logic in SQL repositories.
- Do not add a validation library unless explicitly requested or clearly justified.
- Preserve backward compatibility unless the task explicitly authorizes a breaking API change.
- List every affected file and explain any frontend changes required.
