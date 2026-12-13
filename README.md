## Project Structure

## Windows Setup  (Frontend admin/clinet & backend services in one go)

Install Docker Desktop and enable the WSL 2 backend. Wait until Docker shows Engine running.

Install Git for Windows.

Clone the repository and open the project folder:

git clone https://github.com/prakashsuthardev/dual-apps-demo.git

cd dual-apps-demo

Start the application command:

powershell -ExecutionPolicy Bypass -File .\start.ps1


## Ubuntu Setup (Frontend admin/clinet & backend services in one go)

Install Docker, Docker Compose, and Git:

sudo apt update
sudo apt install -y docker.io docker-compose-v2 git
sudo systemctl enable --now docker
sudo usermod -aG docker $USER
Log out and log back in after running these commands.

Clone the repository:

git clone https://github.com/prakashsuthardev/dual-apps-demo.git

cd dual-apps-demo

Make the startup script executable and run it:
chmod +x start.sh
./start.sh

## Fronted setup
```text
dual-portal-react/
├── index.html
├── vite.config.js
├── package.json
├── README.md
└── src/
    ├── admin/                      # Admin & Super Admin Portal (/admin/*)
    │   ├── adminApi.js             # Axios instance -> Admin DB + admin_token
    │   ├── AdminLogin.jsx          # Admin & Super Admin authentication
    │   ├── AdminDashboard.jsx      # User CRUD, balance auto-sum, lock toggle
    │   └── ManageAdmins.jsx        # Super Admin only: Admin staff management
    │
    ├── client/                     # Client Application (/*)
    │   ├── clientApi.js            # Axios instance -> User DB + client_token
    │   ├── ClientLogin.jsx         # User authentication (rejects locked accounts)
    │   └── ClientDashboard.jsx     # Live auto-syncing balance & profile view
    │
    ├── index.css                   # Tailwind CSS v4 entry
    ├── App.jsx                     # Route isolation (/admin/* vs /*)
    └── main.jsx                    # Application root
```

---

## Quick Start

### 1. Install Dependencies
```bash
npm install
```

### 2. Configure Environment Variables
Create a `.env` file in the root directory to point each Axios instance to its respective backend database service:

```env
VITE_ADMIN_API_URL=http://localhost:5000/api/admin
VITE_CLIENT_API_URL=http://localhost:5000/api/client
```

### 3. Run Development Server
```bash
npm run dev
```
* **Client App:** `http://localhost:5173/`
* **Admin Portal:** `http://localhost:5173/admin`

---

## Security & Isolation Architecture

* **Separate Token Storage:** Sessions are stored under isolated `localStorage` keys (`admin_token` + `admin_role` vs. `client_token`), allowing simultaneous testing in the same browser without token collisions.
* **Strict Route & Role Guards:**
  * `/admin/staff` redirects non-`SUPER_ADMIN` users back to `/admin/dashboard`.
  * `clientApi.js` automatically clears `client_token` and redirects to `/` on any `401` (unauthorized) or `403` (account locked) response.

---

## Expected Backend API Endpoints

### Admin API (`VITE_ADMIN_API_URL`)
* `POST /login` — Authenticates Admin/Super Admin (`{ token, role }`)

### Client API (`VITE_CLIENT_API_URL`)
* `POST /login` — Authenticates active users (`{ token }`); returns `403` if `locked === true`
