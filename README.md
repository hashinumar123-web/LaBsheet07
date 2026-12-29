# HDIT 12103 - Lab Sheet 07 (MySQL + XAMPP)

This project includes the main core tasks from Lab Sheet 07 and several additional challenge features.

## Setup instructions

1. Install XAMPP. Open the XAMPP Control Panel and start **Apache** and **MySQL**.
2. Open `http://localhost/phpmyadmin` in your browser.
3. Open the SQL tab and run the SQL statements from `database/01-create.sql`.
4. Select the `icst_results` database, open its SQL tab, and run `database/02-insert.sql`.
5. In `database/03-user.sql`, replace `CHANGE_THIS_TO_YOUR_DATABASE_PASSWORD` with a password of your choice, then run the SQL statements in phpMyAdmin.
6. In the project root, copy `.env.example` and rename the copy to `.env`. Enter the same password as the value of `DB_PASSWORD`.
7. Open the project folder in VS Code. In the terminal, run:
   ```bash
   npm install
   npm run dev
   ```
8. Open `http://localhost:3000` in your browser.

> Do not share your `.env` password with anyone. The `.gitignore` file prevents `.env` from being added to Git. The `node_modules` folder is not included in this ZIP; `npm install` will create it.

## Project structure

```text
results-api-mysql/
├── database/
│   ├── 01-create.sql
│   ├── 02-insert.sql
│   ├── 03-user.sql
│   └── icst_results.sql
├── public/
│   ├── index.html
│   ├── style.css
│   └── app.js
├── routes/
│   ├── students.js
│   └── modules.js
├── utils/
│   └── grade.js
├── .env.example
├── .gitignore
├── db.js
├── package.json
├── server.js
└── README.md
```

## Included API endpoints

| Method | URL | Purpose |
|---|---|---|
| GET | `/api/students` | Get all students |
| GET | `/api/students?minMarks=70` | Get students with 70 marks or above |
| GET | `/api/students?sort=marks&order=desc` | Sort students by marks |
| GET | `/api/students/summary` | Get count, average, highest marks and pass count |
| GET | `/api/students/:id` | Get one student |
| GET | `/api/students/search?name=Nimali` | Search students safely by name |
| POST | `/api/students` | Add a new student |
| PUT | `/api/students/:id` | Update a student's details |
| DELETE | `/api/students/:id` | Delete a student |
| GET | `/api/modules` | Get the module list |
| GET | `/api/modules-summary` | Get the student count and average for each module |

## Lab task answers and observations

### Task 2 - Look around

- **Database server name/version:** On the phpMyAdmin Home page, find the actual version shown under **Database server** and write it in your report. Do not guess it from the XAMPP version.
- If you stop MySQL and refresh phpMyAdmin, a database connection error will appear (commonly `mysqli::real_connect()` / `HY000/2002`). Start MySQL again and refresh the page; the connection should work.

### Task 3.1 - Let the database say no

1. `marks = 150`: The database rejects this because of the `CHECK (marks <= 100)` constraint.
2. Insert a student without marks: The database rejects it because `marks` is `NOT NULL` and has no default value.
3. Insert a student with `name = NULL`: The database rejects it because `name` is `NOT NULL`.
4. Insert a module using an existing primary key: The database reports a duplicate primary key error.
5. Use `module_code = 'XYZ99999'`: The database reports a foreign key error because that code does not exist in the modules table.

**Why is database validation important?** Even if API validation fails, database constraints help prevent invalid data from being stored. The same rules also apply to other programs that access the database.

### Task 4.1 - SQL queries

```sql
-- 1. Students with 70 marks or more
SELECT name, marks FROM students WHERE marks >= 70;

-- 2. Top two students
SELECT name, marks FROM students ORDER BY marks DESC LIMIT 2;

-- 3. Count, average, highest marks and number of passes
SELECT COUNT(*) AS count, ROUND(AVG(marks), 1) AS average,
       MAX(marks) AS highest, SUM(marks >= 40) AS passed
FROM students;

-- 4. Each student and their module title
SELECT s.name, s.marks, m.title
FROM students s JOIN modules m ON s.module_code = m.code;

-- 5. Every module and its student count
SELECT m.title, COUNT(s.id) AS students
FROM modules m
LEFT JOIN students s ON s.module_code = m.code
GROUP BY m.code, m.title;
```

Expected initial results: `Nimali 78`, `Fathima 91`; top two: `Fathima 91`, `Nimali 78`; summary: `3, 77.7, 91, 3`; module student counts: `3, 0, 0`.

### Task 4.2 - Change and remove data

```sql
UPDATE students SET marks = 82 WHERE name = 'Kavin';
SELECT id, name, marks FROM students WHERE name = 'Kavin';

INSERT INTO students (name, marks, module_code)
VALUES ('Sanduni', 58, 'HDIT 12104');

SELECT m.title, COUNT(s.id) AS students
FROM modules m LEFT JOIN students s ON s.module_code = m.code
GROUP BY m.code, m.title;

-- Find Sanduni's actual ID first, then replace 0 with that ID:
SELECT id, name FROM students WHERE name = 'Sanduni';
DELETE FROM students WHERE id = 0;

UPDATE students SET marks = 64 WHERE name = 'Kavin';
```

Using `WHERE id = ...` is safer because an ID uniquely identifies one row. A name may be shared by multiple students.

### Task 4.3 - Challenge SQL

```sql
-- Average marks for each module; NULL means no student marks are available
SELECT m.title, AVG(s.marks) AS average_marks
FROM modules m LEFT JOIN students s ON s.module_code = m.code
GROUP BY m.code, m.title;

-- Student with the lowest marks
SELECT name, marks FROM students ORDER BY marks ASC LIMIT 1;
```

A module that still has students cannot be deleted because the foreign key protects the related student records.

### Task 6 - API and Postman

The API is implemented in `routes/students.js`. Use the endpoint list above to test it. Follow this Postman test sequence:

1. GET `/api/students`
2. GET `/api/students?minMarks=70`
3. GET `/api/students/summary`
4. GET `/api/students/2` (use Kavin's actual ID if it is different)
5. GET `/api/students/99`
6. POST `/api/students` with `{"name":"Tharindu","marks":35}`
7. POST with `{"name":"   ","marks":150}`
8. POST with `{}`
9. POST with `{"name":"Zero","marks":0}`
10. DELETE `/api/students/<Zero actual id>`
11. Repeat the same DELETE request
12. GET `/api/students/summary`
13. POST an invalid JSON body to confirm that the API returns a 400 response.

Tharindu's ID and `created_at` value are generated by your local MySQL server. Record the actual values shown in phpMyAdmin. Do not submit an invented ID or timestamp. If you update Tharindu's marks to 45, the API grade should become `C`.

### Task 7 - SQL injection

- Unsafe SQL adds user input directly to an SQL statement. The input `x' OR '1'='1` can make the condition always true and may return every row.
- The safe route uses `pool.execute("... WHERE name = ?", [name])`. The input is treated as a value, not as SQL code.
- This project uses the safe version.

### Task 8 - Full-stack test

The web page supports adding, editing, deleting, sorting and searching students. It displays grades, module titles, an overall summary and a module summary.

Use this checklist:

- Open `http://localhost:3000`. Confirm that the initial students and summary appear.
- Add Dilani with 88 marks. Confirm that the record appears in phpMyAdmin.
- Change Dilani's marks to 95 in phpMyAdmin and reload the page. The grade should show A+.
- Restart Node.js. Confirm that the saved student records remain.
- Try an empty name and marks of 150. Validation messages should appear.
- Add a student whose name is `<b>Hi</b>`. It should appear as text, not as bold HTML.
- Delete the test students. Confirm that they disappear from the database.
- Stop MySQL and reload the page. A database connection message should appear.
- Export the database: in phpMyAdmin, select `icst_results` → **Export** → **Quick** → **SQL**. Save it as `database/icst_results.sql`. A starter export file is already included; replace it with your own live export before final submission if required.

### Self-check questions

1. A database keeps data after a restart, supports multiple users and validates data.
2. A primary key uniquely identifies a row (for example, `students.id`). A foreign key links to a primary key in another table (`students.module_code` → `modules.code`).
3. `TINYINT UNSIGNED` stores a numeric value from 0 to 255 and supports numeric checks and calculations. `VARCHAR` stores text.
4. `SELECT name, marks FROM students WHERE marks < 40 ORDER BY marks ASC;`
5. `JOIN` combines matching rows from related tables. `LEFT JOIN` also keeps every row from the left table when there is no matching row in the right table.
6. `DELETE FROM students;` removes every student. First use a `SELECT` with the same `WHERE` condition, then use `DELETE` with a specific `WHERE` condition.
7. Least privilege means giving an account only the permissions it needs. `results_app` receives `SELECT`, `INSERT`, `UPDATE` and `DELETE` permissions on `icst_results` only.
8. `.env` keeps passwords out of source code. `.gitignore` prevents `.env` from being committed.
9. SQL injection happens when user input is treated as SQL code. A placeholder (`?`) and a parameterised query keep user input separate from the SQL statement.
10. The browser should not connect directly to MySQL because database credentials would be exposed. It sends requests to the API using `fetch`; the server communicates securely with MySQL.

## Suggested Git commits from the lab sheet

```bash
git init
git add .
git commit -m "Part 3 database schema and seed data"
git add .
git commit -m "Part 5 database application user"
git add .
git commit -m "Part 6 Express API with MySQL"
git add .
git commit -m "Part 7 SQL injection fixed"
git add .
git commit -m "Add web page"
```

## Before submitting

- Replace the sample database export with your actual phpMyAdmin export.
- Fill in the actual database version for Task 2 and the real ID/timestamp observations for Task 6.
- Make sure `.env` is not included in the ZIP file or uploaded to GitHub.
- Run the project and complete the tests on your own computer before submitting.
