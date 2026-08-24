# Student Attendance Management System

A simple full-stack web application to digitize classroom attendance —
built as a BCA final year project.

## How to Run

1. Make sure Node.js is installed (v14 or above — no other installation needed,
   the project uses **zero external dependencies**, only Node's built-in modules).
2. Open a terminal in this folder.
3. Run:
   ```
   node server.js
   ```
4. Open your browser at `http://localhost:3000`
5. Login with:
   - Username: `teacher`
   - Password: `1234`

## Project Structure

```
attendance-system/
├── server.js          → Backend (routes, business logic, JSON file "database")
├── data/data.json      → Stores student list + attendance records
└── public/
    ├── index.html       → Login page
    ├── dashboard.html    → Add students + mark daily attendance
    ├── report.html        → Attendance % report + defaulter list
    └── style.css           → Shared styling
```

## Modules

1. **Login** — Simple credential check (teacher access only)
2. **Student Management** — Add / remove students (CRUD)
3. **Mark Attendance** — Pick a date, toggle Present/Absent per student, save.
   Re-saving the same date overwrites instead of duplicating.
4. **Report** — Auto-calculates each student's attendance percentage across
   all marked days, and flags anyone below 75% as a defaulter.

## Tech Stack

- **Backend:** Node.js (plain `http` module — no Express, so there's nothing
  hidden in a framework; every route is visible in `server.js`)
- **Frontend:** HTML, CSS, vanilla JavaScript (fetch API for all calls)
- **Storage:** JSON file acting as a lightweight database (easy to swap for
  MySQL/SQLite later — the read/write logic is isolated in two functions)

