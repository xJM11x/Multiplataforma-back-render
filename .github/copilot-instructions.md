# Copilot Instructions – Language Examination Platform

## Project context
This repository contains a web platform for creating, assigning, taking, reviewing, and reporting English and French proficiency examinations using CEFR levels.

The backend uses Node.js, Express, JavaScript, and PostgreSQL. Its current organization separates responsibilities into routes, controllers, services, and repositories. The frontend uses React and Tailwind CSS.

## Required documentation
Before implementing a feature, consult the relevant documentation:

- `docs/business-rules.md`: functional rules and examination workflows.
- `docs/database-schema.md`: PostgreSQL tables, columns, relationships, and constraints.
- `docs/dto-guidelines.md`: DTO responsibilities, naming, structure, and examples.

If a documented rule conflicts with the actual implementation or database migrations, inspect the code and migrations and report the discrepancy. Do not silently invent a rule.

## Backend architecture
Respect the existing responsibility boundaries:

- `routes/`: HTTP routes and middleware composition.
- `controllers/`: read request data, invoke services, and build HTTP responses.
- `services/`: business logic and orchestration.
- `repositories/`: SQL queries and persistence.
- `dtos/`: explicit mapping between internal data and API input/output contracts.
- `validators/` (if present): request validation and type/format checks.
- `middlewares/`: authentication, authorization, and centralized error handling.

Do not put SQL in controllers or DTOs. Do not put HTTP-specific objects (`req`, `res`) in services or repositories. DTOs must not execute queries or contain business workflows.

## DTO rules
- Use plain JavaScript objects and small mapping functions by default. Do not introduce classes solely to create DTOs.
- Separate request/input DTOs from response/output DTOs.
- Map database rows to response DTOs in a dedicated mapper or DTO module, not throughout controllers.
- Never return raw database rows (`SELECT *` results) directly from controllers.
- Explicitly select and expose only fields needed by the API.
- Never expose password hashes, tokens, internal secrets, or fields that the client does not need.
- Keep database naming (`snake_case`) separate from API naming (`camelCase`) when that is the established API convention.
- Do not treat DTO mapping as validation. Validate untrusted request data at the route/controller boundary or with the project's validation layer.
- Do not trust client-supplied role, student ID, score, review status, attempt status, timestamps, or ownership when these values must be determined by the authenticated user or server.
- Preserve existing response contracts unless the task explicitly requests a breaking change.
- When adding or changing an endpoint, update its DTO mapping and document the response shape.

## Database rules
- Use parameterized SQL.
- Keep SQL in repositories.
- Respect foreign keys, CHECK constraints, unique constraints, and partial indexes.
- Use transactions for multi-step operations that must be atomic.
- Consult `docs/database-schema.md` before changing database access.
- Do not assume a column, table, or relationship exists without verifying the schema and migrations.

## Security and correctness
- Enforce authentication and role-based authorization on the backend; frontend route protection is not sufficient.
- Verify that a student owns the attempt and is eligible for the assigned examination.
- Enforce `available_from`, `available_until`, `max_attempts`, section deadlines, and completion state on the server.
- Do not rely on frontend timers or client-calculated scores.
- Validate uploaded audio files, file size, MIME type, and ownership before accepting them.
- Do not expose answer keys or `is_correct` values to students before the appropriate evaluation stage.
- Avoid logging passwords, tokens, private answer content, or other sensitive data.

## Development approach
Before editing:
1. Inspect the relevant route, controller, service, repository, middleware, DTO, and frontend usage.
2. Identify the current API contract and callers.
3. Check related database constraints and business rules.
4. Make the smallest coherent change.

After editing:
1. Check all affected call sites.
2. Keep success and error response shapes consistent.
3. Consider pagination, empty results, null values, and invalid IDs.
4. Add or update tests when the project has a test setup.
5. Explain any assumptions and any required database migration.

Do not create speculative files, endpoints, columns, or dependencies. Ask for clarification when a required business decision is not documented.
