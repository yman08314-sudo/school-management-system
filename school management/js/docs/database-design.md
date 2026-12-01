# Suggested future database design

For a production backend, use relational tables such as:

- `users` (id, name, email, password_hash, role_id, status, created_at)
- `roles` and `permissions`
- `students` (student_number, personal details, department_id, program, status)
- `teachers` (employee_number, personal details, department_id)
- `departments`, `courses`, `classes`, `subjects`
- `enrollments` (student_id, course_id, academic_year, semester, status)
- `attendance` (student_id, subject_id, class_date, status, recorded_by)
- `examinations` and `grades`
- `payments` (student_id, amount, method, reference, status)
- `timetable`
- `announcements`, `notifications`, `audit_logs`

Use foreign keys, unique constraints, transactions, indexes and server-side authorization. This document is a suggested schema, not an implemented database migration.
