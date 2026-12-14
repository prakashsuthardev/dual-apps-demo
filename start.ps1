# PowerShell equivalent of start.sh (no bash required). Run from the project root:
#   powershell -ExecutionPolicy Bypass -File .\start.ps1
Set-Location $PSScriptRoot
$ErrorActionPreference = "Continue"   # native stderr must not abort; we check $LASTEXITCODE

Write-Host "Starting MySQL, Kafka, Backend, and Frontend containers..."
docker compose up -d --build
if ($LASTEXITCODE -ne 0) { throw "docker compose up failed (exit $LASTEXITCODE)" }

Write-Host "Waiting for MySQL to accept connections..."
do {
    docker exec dual_portal_mysql mysqladmin ping -h "127.0.0.1" -uroot -proot_secret_password --silent 2>$null | Out-Null
    $ready = ($LASTEXITCODE -eq 0)
    if (-not $ready) { Start-Sleep -Seconds 2 }
} until ($ready)

Write-Host "Applying database migrations..."
Get-Content -Raw ./db-init/01-init.sql | docker exec -i dual_portal_mysql mysql -uroot -proot_secret_password 2>$null
if ($LASTEXITCODE -ne 0) { throw "Database migration failed (exit $LASTEXITCODE)" }

Write-Host "Seeding Super Admin, Admin, and Client users..."
$seedJs = @'
const bcrypt = require("bcryptjs");
const mysql = require("mysql2/promise");

(async () => {
  const superHash = await bcrypt.hash("Super@123", 10);
  const adminHash = await bcrypt.hash("Admin@123", 10);
  const clientHash = await bcrypt.hash("Client@123", 10);
  const ashaHash = await bcrypt.hash("Asha@123", 10);
  const rohanHash = await bcrypt.hash("Rohan@123", 10);

  const adminConn = await mysql.createConnection(process.env.ADMIN_DB_URL);
  await adminConn.execute(
    `INSERT INTO admins (name, email, password_hash, role)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name=VALUES(name), password_hash=VALUES(password_hash), role=VALUES(role)`,
    ["Vikram Mehta", "superadmin@portal.com", superHash, "SUPER_ADMIN"]
  );
  await adminConn.execute(
    `INSERT INTO admins (name, email, password_hash, role)
     VALUES (?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name=VALUES(name), password_hash=VALUES(password_hash), role=VALUES(role)`,
    ["Neha Sharma", "admin@portal.com", adminHash, "ADMIN"]
  );
  await adminConn.end();

  const clientConn = await mysql.createConnection(process.env.CLIENT_DB_URL);
  await clientConn.execute(
    `INSERT INTO users (name, city, email, password_hash, mobile, amount, locked)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name=VALUES(name), city=VALUES(city), password_hash=VALUES(password_hash), mobile=VALUES(mobile)`,
    ["Aarav Patel", "Ahmedabad", "client@portal.com", clientHash, "+91 98765 43210", 5000.00, false]
  );
  await clientConn.execute(
    `INSERT INTO users (name, city, email, password_hash, mobile, amount, locked)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name=VALUES(name), city=VALUES(city), password_hash=VALUES(password_hash), mobile=VALUES(mobile)`,
    ["Asha Patel", "Ahmedabad", "asha.patel@portal.com", ashaHash, "9876500011", 0, false]
  );
  await clientConn.execute(
    `INSERT INTO users (name, city, email, password_hash, mobile, amount, locked)
     VALUES (?, ?, ?, ?, ?, ?, ?)
     ON DUPLICATE KEY UPDATE name=VALUES(name), city=VALUES(city), password_hash=VALUES(password_hash), mobile=VALUES(mobile)`,
    ["Rohan Desai", "Surat", "rohan.desai@portal.com", rohanHash, "9876500022", 0, false]
  );
  await clientConn.end();
  process.exit(0);
})().catch((err) => {
  console.error("Seed error:", err);
  process.exit(1);
});
'@
$seedJs | docker exec -i dual_portal_backend node -
if ($LASTEXITCODE -ne 0) { throw "Seeding failed (exit $LASTEXITCODE)" }

Write-Host ""
Write-Host "=================================================================="
Write-Host "  ALL SERVICES RUNNING & SEEDED SUCCESSFULLY"
Write-Host "=================================================================="
Write-Host "  APPLICATION URLS"
Write-Host "  - Client Portal : http://localhost:5173/"
Write-Host "  - Admin Portal  : http://localhost:5174/"
Write-Host "  - Backend API   : http://localhost:5000"
Write-Host "  - phpMyAdmin    : http://localhost:8080  (server: mysql, user: portal_user)"
Write-Host "  - Kafka Broker  : kafka:9092 inside Docker (Topic: user-events)"
Write-Host "------------------------------------------------------------------"
Write-Host "  MYSQL CONNECTION DETAILS"
Write-Host "  - Host          : localhost (Docker network: mysql)"
Write-Host "  - Port          : 3306"
Write-Host "  - Admin DB Name : admin_db"
Write-Host "  - Client DB Name: client_db"
Write-Host "  - App Username  : portal_user"
Write-Host "  - App Password  : portal_password"
Write-Host "  - Root Password : root_secret_password"
Write-Host "------------------------------------------------------------------"
Write-Host "  SEEDED LOGIN CREDENTIALS"
Write-Host "  1. SUPER ADMIN  -> Email: superadmin@portal.com | Pass: Super@123"
Write-Host "  2. ADMIN        -> Email: admin@portal.com      | Pass: Admin@123"
Write-Host "  3. CLIENT USER  -> Email: client@portal.com     | Pass: Client@123"
Write-Host "  4. CLIENT USER  -> Email: asha.patel@portal.com | Pass: Asha@123"
Write-Host "  5. CLIENT USER  -> Email: rohan.desai@portal.com | Pass: Rohan@123"
Write-Host "=================================================================="
