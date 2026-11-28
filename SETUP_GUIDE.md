# Dormify — Client Setup Guide

Hostel management system with Admin, Student, and Parent panels.

---

## 1. What you need installed

| Software | Version | Download |
|----------|---------|----------|
| **Node.js** | 18 or newer (LTS recommended) | https://nodejs.org |
| **MySQL** | 8.x | https://dev.mysql.com/downloads/installer/ |
| **npm** | Comes with Node.js | — |

Optional: **MySQL Workbench** (easier database import) — https://dev.mysql.com/downloads/workbench/

Verify installation (open Command Prompt or PowerShell):

```bash
node -v
npm -v
mysql --version
```

---

## 2. Unzip the project

Extract the zip. You should see:

```
dormify/
├── backend/          ← Node.js API server
├── frontend/         ← React website
└── SETUP_GUIDE.md    ← this file
```

---

## 3. Prepare the zip before sending (for developers)

When creating the zip for a client, **do not include**:

- `backend/node_modules/`
- `frontend/node_modules/`
- `backend/.env` (send `.env.example` instead)
- Large personal uploads in `backend/private/profiles/` (optional)

The client will run `npm install` themselves.

---

## 4. Create the MySQL database

### Option A — phpMyAdmin (XAMPP / WAMP / hosting panel)

1. Start **Apache** and **MySQL** (XAMPP Control Panel → Start).
2. Open phpMyAdmin in your browser:
   - XAMPP: **http://localhost/phpmyadmin**
   - WAMP: **http://localhost/phpmyadmin**
3. Click **New** in the left sidebar.
4. Database name: `dormify` → click **Create**.
5. Click the **`dormify`** database in the left sidebar (it must be selected).
6. Open the **Import** tab at the top.
7. Click **Choose File** and select:
   ```
   dormify/backend/schema.sql
   ```
   (the `schema.sql` file from the unzipped project)
8. Scroll down and click **Go** / **Import**.
9. Wait for the green success message.
10. Click **`dormify`** in the left sidebar again — you should see tables like `users`, `students`, `admin`, `daily_attendance`, `hostel_locations`, etc.

**If Import fails** (file too large or timeout):

1. Select the `dormify` database.
2. Open the **SQL** tab.
3. Open `backend/schema.sql` in Notepad, copy **all** the text, paste into the SQL box.
4. Click **Go**.

> The first line of `schema.sql` is `USE dormify;` — make sure you created the `dormify` database first (step 3–4).

### Option C — Command line

```bash
mysql -u root -p -e "CREATE DATABASE IF NOT EXISTS dormify;"
mysql -u root -p dormify < backend/schema.sql
```

> `schema.sql` creates all tables and adds a sample hostel geofence location. Update real GPS coordinates later in **Admin → Geofence Management**.

---

## 5. Configure backend environment

1. Go to the `backend` folder.
2. Copy the example env file:
   ```bash
   copy .env.example .env
   ```
   (On Mac/Linux: `cp .env.example .env`)
3. Edit `backend/.env`:

| Variable | What to set |
|----------|-------------|
| `DB_HOST` | `localhost` |
| `DB_USER` | Your MySQL username (often `root`) |
| `DB_PASSWORD` | Your MySQL password (leave empty if none) |
| `DB_NAME` | `dormify` |
| `PORT` | `5000` |
| `JWT_SECRET` | Any long random string (e.g. `mySecretKey_dormify_2026_xyz`) |
| `EMAIL_USER` | Gmail address for OTP emails |
| `EMAIL_PASS` | Gmail **App Password** (not your normal Gmail password) |

### Gmail App Password (for OTP signup emails)

1. Enable 2-Step Verification on your Google account.
2. Go to Google Account → Security → App passwords.
3. Create an app password for "Mail".
4. Paste that 16-character password into `EMAIL_PASS`.

---

## 6. Install backend dependencies

```bash
cd backend
npm install
```

---

## 7. Create the admin account

From the `backend` folder:

```bash
node scripts/reset-admin-password.js admin@dormify.com Admin@123
```

Replace the email and password with what you want. This script **creates** the admin if none exists, or **resets** the password if the email already exists.

**Login on the website:**
- Email: `admin@dormify.com`
- Password: `Admin@123` (or whatever you set)
- Role: **Admin**

---

## 8. Install frontend dependencies

Open a **new** terminal:

```bash
cd frontend
npm install
```

---

## 9. Run the application

You need **two terminals** running at the same time.

### Terminal 1 — Backend (API)

```bash
cd backend
npm start
```

Expected output:
```
Server running on port 5000
Curfew cron scheduled at 22:00 (Asia/Karachi)
Daily attendance reminder cron scheduled at 18:00 (Asia/Karachi)
```

### Terminal 2 — Frontend (website)

```bash
cd frontend
npm start
```

The browser should open automatically at:

**http://localhost:3000**

---

## 10. First-time admin setup checklist

After logging in as Admin:

1. **Geofence Management** — Set your hostel name, GPS latitude/longitude, and radius (meters). Required for student check-in/out and daily attendance.
2. **Room Management** — Add rooms.
3. **Manage Students** — Add students (or let them self-register and approve under **Student Registrations**).
4. **Fee Management** — Add fee records as needed.

---

## 11. User roles

| Role | How account is created |
|------|------------------------|
| **Admin** | `node scripts/reset-admin-password.js` (step 7) |
| **Student** | Self signup on website, then admin approves in **Student Registrations** |
| **Parent** | Self signup, links to student via student email |

---

## 12. Automatic scheduled notifications

These run automatically while the backend server is running:

| Time | Job |
|------|-----|
| **6:00 PM** | Reminds students & parents if daily attendance was not marked |
| **10:00 PM** | Curfew alert if student checked out but not checked in |

Change times in `backend/.env`:
```
DAILY_ATTENDANCE_REMINDER_HOUR=18
CURFEW_HOUR=22
TIMEZONE=Asia/Karachi
```

Restart the backend after changing `.env`.

---

## 13. Ports and URLs

| Service | URL |
|---------|-----|
| Frontend (website) | http://localhost:3000 |
| Backend (API) | http://localhost:5000 |
| API health check | http://localhost:5000/ |

The frontend is configured to call `http://localhost:5000`. Both must run on the same machine during development.

---

## 14. Troubleshooting

### "Database error" on login
- Check MySQL is running (Windows: Services → MySQL).
- Verify `DB_USER`, `DB_PASSWORD`, `DB_NAME` in `backend/.env`.
- Confirm `schema.sql` was imported into `dormify`.

### OTP email not sent on signup
- Check `EMAIL_USER` and `EMAIL_PASS` in `.env`.
- Use a Gmail **App Password**, not your normal password.
- Check backend terminal for email error messages.

### Login returns 500 error
- Restart the backend after changing `.env`.
- Ensure MySQL service is running.

### Student attendance / geofence fails
- Admin must configure **Geofence Management** with correct GPS coordinates.
- Student must allow location permission in the browser.
- GPS works best on mobile or a device with real location (not all desktops).

### `npm` or `node` not recognized
- Reinstall Node.js from https://nodejs.org
- Close and reopen the terminal after install.

### Port already in use
- Change `PORT=5001` in `backend/.env` and update frontend URLs in `frontend/src/services/api.js` and `frontend/src/socket.js` to match.
- Or stop the other program using port 5000/3000.

---

## 15. Production deployment (brief)

For a live server (not localhost):

1. Build frontend: `cd frontend && npm run build`
2. Serve the `frontend/build` folder with nginx or similar.
3. Run backend with PM2: `pm2 start server.js --name dormify-api`
4. Update API URLs in frontend before building (replace `localhost:5000`).
5. Use a production MySQL database and strong `JWT_SECRET`.
6. Enable HTTPS for GPS/location features in browsers.

---

## 16. Quick start summary

```bash
# 1. Create DB and import schema (MySQL Workbench or CLI)
CREATE DATABASE dormify;
# import backend/schema.sql

# 2. Backend setup
cd backend
copy .env.example .env
# edit .env with your MySQL + email settings
npm install
node scripts/reset-admin-password.js admin@dormify.com Admin@123
npm start

# 3. Frontend setup (new terminal)
cd frontend
npm install
npm start

# 4. Open http://localhost:3000 → Login as Admin
```

---

**Support:** For technical issues, contact your Dormify developer with the error message from the browser console (F12) and the backend terminal output.
