# src/features/projects/ — Plan

## Scope
`Project` entity business logic only — no UI (UI is `src/app/teacher` for authoring, `src/app/student` for browsing, `src/app/admin` for read-only oversight).

## Entity fields (table: `projects`)
`id`, `title`, `requirements`, `links`, `date`, `deadline`, `teacherId` (→ `users.id`), `publishDate`, `field`.

## Responsibilities
- **Create/update/delete** a project — only the owning teacher (`teacherId === current user id`) may mutate it.
- **Publish** — setting `publishDate` makes the project visible to students; unpublished projects are only visible to their owning teacher (and admin, read-only).
- **List**:
  - All projects (admin, read-only).
  - Own projects (teacher).
  - Published-only projects (student), filterable by `field`, sortable by `deadline`.
- **Validation**: `title` and `requirements` required; `deadline` required and must be in the future at creation/publish time.

## Depends on
`src/db` (`projects`, `users` tables).

## Consumed by
`src/app/teacher` (create/edit/publish/own-list), `src/app/student` (browse/detail), `src/app/admin` (read-only list).
