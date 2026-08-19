# 🎓 Intern Status Tracker - Full-Stack Application


## 📖 Project Overview


The Intern Status Tracker is a robust, responsive full-stack application designed to record and manage the daily work updates of candidates. It enables administrators to efficiently track candidate profiles, monitor daily submissions, and view a comprehensive dashboard highlighting active candidates, average progress, and, crucially, an automated list of interns who have missed their daily status reports.

This project strictly adheres to the provided assignment guidelines, utilizing a robust Python backend and a dependency-free vanilla JavaScript frontend.


## 🚀 Architecture & Technologies


* **Backend:** Python, FastAPI, Pydantic (for strict data validation)
* **Database:** PostgreSQL, SQLAlchemy (ORM)
* **Frontend:** Vanilla HTML, CSS, JavaScript (No frontend frameworks used), Bootstrap 5 for responsive styling
* **Containerization:** Docker & Docker Compose
* **Testing:** Pytest, HTTPX


## ✨ Core Features


### 1. Candidate Management

* Complete CRUD functionality (Create, Read, Update, Delete)
* Ability to mark a candidate as **Active** or **Inactive**
* Records candidate details: Full Name, Email, Training Track, and timestamps

### 2. Daily Status Management

* Interns can submit one status per date containing: Work completed, Topics learned, Blockers, Next-day plan, and an estimated completion percentage (strictly validated between **0–100**)

* **Data Integrity:** The database prevents a candidate from submitting more than one status for the same date using a unique constraint
* Includes filtering capabilities by date and candidate

### 3. Interactive Dashboard

* Displays total active candidates, number of submissions today, and missing submissions
* Calculates the average completion percentage dynamically
* Clearly highlights the list of missing candidates who have not submitted their report for the selected date


## 🛠️ Setup & Installation Instructions


The application is fully containerized and can be started with a single command on a clean system.

### 1. Clone the Repository

```bash
git clone <your-repository-url>
cd intern-status-tracker
```
### 2. Environment Variables

The project includes an `.env.example` file. The default credentials in `docker-compose.yml` work out-of-the-box for local development. Initialize your `.env` file by copying the example:
```bash

cp .env.example .env

```
### 3. Start the Application

Ensure Docker Desktop / Docker Engine is running, then execute:
```bash

docker compose up --build
```
### 4. Access the Platform

* **Frontend UI:** `http://localhost:8080` (or `http://localhost` depending on your host port)
* **Backend API & Swagger Docs:** `http://localhost:8000/docs`


## 🗄️ Database Design


The relational database schema is implemented in PostgreSQL and utilizes persistent volumes.

1. **`candidates` table:** `id`, `full_name`, `email`, `training_track`, `is_active`, `created_at`, `updated_at`

2. **`daily_statuses` table:** `id`, `candidate_id` (Foreign Key), `status_date`, `work_completed`, `topics_learned`, `blockers`, `next_day_plan`, `completion_percentage`, `created_at`, `updated_at`

**Constraint Note:** A `UniqueConstraint` on `(candidate_id, status_date)` guarantees data integrity at the database level.


## 📡 Minimum API Endpoints


The API follows RESTful conventions and provides clear error handling (e.g., HTTP 404 for missing records, HTTP 400 for duplicate dates).

### Candidates

* `POST /api/candidates/`
* `GET /api/candidates/`
* `GET /api/candidates/{id}`
* `PUT /api/candidates/{id}`
* `DELETE /api/candidates/{id}`

### Daily Statuses

* `POST /api/statuses/`
* `GET /api/statuses/` (Supports query parameters: `candidate_id`, `status_date`, `date_from`, `date_to`)
* `GET /api/statuses/{id}`
* `PUT /api/statuses/{id}`
* `DELETE /api/statuses/{id}`

### Dashboard

* `GET /api/dashboard/summary?date=YYYY-MM-DD`


## 🧪 Automated Testing


Integration tests are written using `pytest`. The test suite covers candidate creation, status creation, rejection of duplicate daily statuses, status updates, handling missing records, and identifying missing candidates.

To run the test suite, ensure the containers are running and execute:

```bash

docker compose exec backend sh -c "PYTHONPATH=. pytest -v"

```

## 📝 Assumptions Made


* The frontend utilizes the browser-native `fetch()` API for seamless asynchronous communication without external libraries

* A basic web server (like Nginx) effectively handles the serving of static frontend files on the assigned port

* Deleting a candidate utilizes cascading deletes or clean foreign-key constraints to prevent orphaned records

* **Edit** and **Delete** frontend operations feature JavaScript `confirm()` alerts to prevent accidental data loss


## 📸 Screenshots of the Working Application

**1. Dashboard Overview & Missing Candidate Alerts**

![Dashboard View](screenshots/dashboard.png)

**2. Candidate Registration & Status Submission Forms**

![Management Forms](screenshots/forms.png)

---

*Developed as part of the Full-Stack Development Assignment.*