```markdown
# 🎓 Intern Status Tracker - Premium Full-Stack Application

## 📖 Project Overview

The Intern Status Tracker is a highly responsive, robust, and premium full-stack application engineered to streamline the daily work reporting process for interns and administrators. Evolving from a basic CRUD application, it now boasts a **Dual-Portal SAAS-level UI**, advanced time-zone handling, background smart-polling, and comprehensive analytics. 

Administrators are empowered to effortlessly manage candidate profiles, export clean data to CSV, and monitor daily submissions through real-time toast notifications. For interns, a dedicated analytical portal provides actionable insights into their performance (submission rates, total days, current progress) alongside strict, data-preserving submission workflows.

This project strictly adheres to robust software engineering principles, utilizing a Python FastAPI backend, an independent Vanilla JavaScript frontend, and fully containerized deployment.

## 🚀 Architecture & Technologies

* **Backend Framework:** Python, FastAPI, Pydantic (for strict data validation & serialization)
* **Database Management:** PostgreSQL with SQLAlchemy (ORM)
* **Frontend:** Pure HTML5, CSS3, and Vanilla JavaScript (Zero frontend framework dependencies)
* **UI/UX Design:** Bootstrap 5, Chart.js (Data Visualization), FontAwesome Icons, Animate.css, Custom Toast Notifications, and Premium CSS Loaders/Spinners
* **Containerization:** Docker & Docker Compose
* **Testing:** Pytest, HTTPX

## ✨ Comprehensive Feature Set

### 1. 🔐 Dual-Portal Authentication
* **Intern Access:** Secure, frictionless login using a Registered Email and a system-generated 4-Digit PIN.
* **Admin Access:** Secure Username/Password authentication, featuring an integrated Admin Signup request pipeline (requires Super Admin approval).

### 2. 📊 Smart Admin Dashboard (Premium SAAS UI)
* **Real-Time Notification Engine:** Implements a "Smart Background Polling" logic that fetches data silently every 10 seconds. It instantly triggers Toast Popups when an intern submits or updates a report without overloading the server.
* **Intelligent Notification Memory:** A bell icon with a red dot indicator that leverages `localStorage` to remember if the admin has reviewed the latest updates, preventing redundant alerts across page reloads.
* **Dual-Sorting Analytics Tables:** 
  * *Completed Reports:* Sorted dynamically by Highest Progress Percentage.
  * *Latest Status:* Sorted chronologically by Most Recent Activity (using `updated_at` timestamps).
* **Historical Data Filtering:** Admins can effortlessly select past dates to review historical dashboard metrics.
* **UI Aesthetics:** Features 4-sided colored boundary metric cards with modern hover-lift animations.

### 3. 🧑‍🎓 Dedicated Intern Portal
* **Performance Metric Cards:** Interns are greeted with visually distinct SAAS-style cards displaying: Total Submissions, Today's Submission Status (Yes/No), Overall Submission Rate (%), and Latest Progress (%).
* **Strict Daily Logic:** Interns are restricted to submitting only one report per local calendar day.
* **Controlled Editing:** Interns are allowed to edit their today's status **only once**. The system strictly tracks the `intern_edit_count` and displays clear visual warnings.
* **Local Timezone Synchronization:** JavaScript dynamically handles local time to ensure the date doesn't roll over to the next day prematurely based on UTC offsets.

### 4. 🧑‍💻 Candidate Lifecycle Management
* Complete CRUD operations (Create, Read, Update, Delete) with interactive confirmation alerts.
* Toggle candidates between **Active** and **Inactive** statuses.
* Auto-generates a unique 4-digit numeric PIN upon new intern registration.

### 5. 📈 Clean Data Export
* **CSV Generation:** Highly optimized CSV export functionality for both Candidate rosters and Daily Status histories.
* Cleaned headers and data rows (includes Training Tracks, fallback text for missing data, and safely excludes internal logic columns like `intern_edit_count` for a professional spreadsheet look).

## 🛠️ Setup & Installation Instructions

The application is fully containerized, ensuring a consistent environment across any system.

### 1. Clone the Repository
```bash
git clone <your-repository-url>
cd intern-status-tracker

```

### 2. Environment Configuration

The project includes an `.env.example` file. The default database credentials mapped in `docker-compose.yml` work out-of-the-box for local development. Initialize your `.env` file:

```bash
cp .env.example .env

```

### 3. Build and Start the Application

Ensure Docker Desktop or Docker Engine is running, then execute:

```bash
docker compose up --build

```

### 4. Access the Platform

* **Frontend UI:** Navigate to `http://localhost:8080`
* **Backend API & Swagger Docs:** Navigate to `http://localhost:8000/docs`

## 🗄️ Database Schema Design

The relational database is architected in PostgreSQL and utilizes persistent Docker volumes.

1. **`candidates` table:** `id`, `full_name`, `email`, `training_track`, `pin`, `is_active`, `created_at`, `updated_at`
2. **`daily_statuses` table:** `id`, `candidate_id` (Foreign Key), `status_date`, `work_completed`, `topics_learned`, `blockers`, `next_day_plan`, `completion_percentage`, `intern_edit_count`, `created_at`, `updated_at`

*Integrity Check:* A `UniqueConstraint` on the combination of `(candidate_id, status_date)` enforces strict daily limits directly at the database layer.

## 📡 RESTful API Endpoints

### Candidates API (`/api/candidates`)

* `POST /` - Register new candidate
* `GET /` - Retrieve all (Supports query parameters: `search`, `skip`, `limit`)
* `GET /{id}` - Fetch single candidate
* `GET /{id}/summary` - Fetch analytical data for intern dashboard
* `PUT /{id}` - Update profile
* `DELETE /{id}` - Remove candidate

### Daily Statuses API (`/api/statuses`)

* `POST /` - Submit daily report
* `GET /` - Retrieve reports (Supports: `candidate_id`, `status_date`, `date_from`, `date_to`)
* `GET /export/csv` - Download clean CSV reports
* `PUT /{id}` - Edit specific report
* `DELETE /{id}` - Remove report

### Dashboard API (`/api/dashboard`)

* `GET /summary?date=YYYY-MM-DD` - Serves consolidated, aggregated data for the admin overview

## 🧪 Automated Testing

Robust integration tests are engineered using `pytest` and `HTTPX`. The test suite covers candidate creation, status generation, duplication rejection, status updates, handling unrecorded entries, and automated missing candidate detection.

To execute the test suite inside the container:

```bash
docker compose exec backend sh -c "PYTHONPATH=. pytest -v"

```

## 📝 Technical Assumptions & Considerations

* The frontend utilizes the browser-native `fetch()` API for seamless, lightweight asynchronous communication.
* Deleting a candidate will utilize cascading deletes or clean foreign-key constraints to prevent orphaned status records in the database.
* To prevent accidental data loss, all destructive frontend actions (Edit/Delete) prompt the user with native JavaScript `confirm()` alerts.
* The frontend relies on system local time to lock the calendar inputs to "Today", guaranteeing timezone accuracy regardless of the server's UTC setting.

## 📸 Screenshots of the Working Application

![Admin Signup](screenshots/admin-signup.png)

![Admin Login](screenshots/admin-login.png)

![Admin Approved](screenshots/admin-approved.png)

![Admin Dashboard](screenshots/admin-dashboard.png)

![Manage Candidates](screenshots/manage-candidates.png)

![Edit Candidate by Admin](screenshots/edit-candidate-byadmin.png)

![Admin Manage Daily Status](screenshots/admin-manage-dailystatus.png)

![Edit Status Form by Admin](screenshots/edit-status-form-byadmin.png)

![Export CSV](screenshots/export-csv.png)

![Intern Login](screenshots/intern-login.png)

![Intern Dashboard](screenshots/intern-dashboard.png)

![Intern Status Edit Form](screenshots/intern-statusedit-form.png)

![View Status](screenshots/view-status.png)

---

*Architected and developed as a comprehensive Full-Stack Engineering solution.*