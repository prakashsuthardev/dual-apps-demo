# Dual Portal – Setup Guide (Windows & Ubuntu)

This project runs as Docker containers: MySQL, Kafka, the backend API, and the frontend. You do not need to install Node.js, MySQL, or Kafka on your machine. Docker does that for you.

---

## 1. What you need (one time)

| Tool | Windows | Ubuntu |
|---|---|---|
| Docker | Docker Desktop (with WSL 2 backend) | Docker Engine + Compose plugin |
| Git | Git for Windows | `git` |
| Free ports | 3306, 5000, 5173, 5174, 8080 | 3306, 5000, 5173, 5174, 8080 |

Make sure nothing else is using ports 3306, 5000, 5173, 5174, or 8080 before you start.

---

## 2. Windows setup

1. **Install Docker Desktop** from https://www.docker.com/products/docker-desktop/. Enable the WSL 2 backend when asked, restart Windows if prompted, then open Docker Desktop and wait until it shows **"Engine running"**.
2. **Install Git for Windows** from https://git-scm.com/download/win (keep the default options).
3. **Get the code.** Open PowerShell and run:
   ```powershell
   git clone <REPOSITORY_URL> dual-apps-demo
   cd dual-apps-demo
   ```
   If you received the project as a zip file, unzip it and open PowerShell inside the `dual-apps-demo` folder instead.
4. **Start everything.** Run:
   ```powershell
   powershell -ExecutionPolicy Bypass -File .\start.ps1
   ```
   The first run downloads images and builds the containers, which can take 5–10 minutes. Wait until the script prints **"ALL SERVICES RUNNING & SEEDED SUCCESSFULLY"** and the login list.
5. **Open the apps** in your browser (see section 4).

---

## 3. Ubuntu setup

1. **Install Docker, Compose, and Git:**
   ```bash
   sudo apt update
   sudo apt install -y docker.io docker-compose-v2 git
   sudo systemctl enable --now docker
   sudo usermod -aG docker $USER
   ```
   Then **log out and log back in** so the group change applies. (Alternatively, follow the official guide at https://docs.docker.com/engine/install/ubuntu/.)
2. **Get the code:**
   ```bash
   git clone <REPOSITORY_URL> dual-apps-demo
   cd dual-apps-demo
   ```
   If you received a zip file, unzip it and `cd` into the `dual-apps-demo` folder.
3. **Make the script executable** (only needed once):
   ```bash
   chmod +x start.sh
   ```
4. **Start everything:**
   ```bash
   ./start.sh
   ```
   Wait until the script prints **"ALL SERVICES RUNNING & SEEDED SUCCESSFULLY"**.

---

## 4. Open the apps

| Portal | URL |
|---|---|
| Client portal | http://localhost:5173/ |
| Admin portal | http://localhost:5174/ |
| phpMyAdmin | http://localhost:8080 |
| Backend API | http://localhost:5000 |

### Demo login accounts

These are demo accounts for local testing only.

| Role | Email | Password | Sign in at |
|---|---|---|---|
| Super Admin | superadmin@portal.com | Super@123 | http://localhost:5174/ |
| Admin | admin@portal.com | Admin@123 | http://localhost:5174/ |
| Client | client@portal.com | Client@123 | / |
| Client | asha.patel@portal.com | Asha@123 | / |
| Client | rohan.desai@portal.com | Rohan@123 | / |

---

## 5. Daily use

| Task | Windows (PowerShell) | Ubuntu |
|---|---|---|
| Start everything | `powershell -ExecutionPolicy Bypass -File .\start.ps1` | `./start.sh` |
| Stop everything (keeps data) | `docker compose down` | `docker compose down` |
| Stop and erase all data | `docker compose down -v` | `docker compose down -v` |
| View backend logs | `docker logs -f dual_portal_backend` | `docker logs -f dual_portal_backend` |

Running the start script again is safe. It updates the seeded accounts' passwords and profile details but keeps balances.

**Erasing data:** `docker compose down -v` deletes the database. The next start recreates the database and seeds it again.

---

## 6. Troubleshooting

- **"docker: command not found" / "Cannot connect to the Docker daemon"**: Docker is not running. Open Docker Desktop (Windows) or run `sudo systemctl start docker` (Ubuntu).
- **Ubuntu: "permission denied" on the Docker socket**: you have not logged out and back in after `usermod -aG docker`. Log out, log back in, and try again.
- **Windows: script blocked**: always start it with the `-ExecutionPolicy Bypass` command in section 2.
- **Port already in use**: stop the other program using ports 3306, 5000, 5173, 5174, or 8080, then start again.
- **Backend code looks outdated after an edit** (Windows): run `docker restart dual_portal_backend`.
- **Login fails right after first start**: wait a few seconds for MySQL to finish starting, then try again. The start script waits for MySQL, so this is rare.

---

## 7. Important

These passwords and settings are for local demo use only. Before any real deployment, change every password, set real JWT secrets, enable TLS for the database connection, and remove the demo accounts.
