#!/usr/bin/env bash
set -e

echo "Starting MySQL, Kafka, Backend, and Frontend containers..."
docker compose up -d --build

echo "Waiting for MySQL to accept connections..."
# TCP (127.0.0.1) so we only pass once the real server is up, not the temporary init server
until docker exec dual_portal_mysql mysqladmin ping -h "127.0.0.1" -u"root" -p"root_secret_password" --silent >/dev/null 2>&1; do
  sleep 2
done

echo "Applying database migrations..."
docker exec -i dual_portal_mysql mysql -u"root" -p"root_secret_password" < ./db-init/01-init.sql

echo "Seeding Super Admin, Admin, and Client users..."
docker exec -i dual_portal_backend node -e '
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
'

echo ""
echo "=================================================================="
echo "  ALL SERVICES RUNNING & SEEDED SUCCESSFULLY"
echo "=================================================================="
echo "  APPLICATION URLS"
echo "  - Client Portal : http://localhost:5173/"
echo "  - Admin Portal  : http://localhost:5174/"
echo "  - Backend API   : http://localhost:5000"
echo "  - phpMyAdmin    : http://localhost:8080  (server: mysql, user: portal_user)"
echo "  - Kafka Broker  : kafka:9092 inside Docker (Topic: user-events)"
echo "------------------------------------------------------------------"
echo "  MYSQL CONNECTION DETAILS"
echo "  - Host          : localhost (Docker network: mysql)"
echo "  - Port          : 3306"
echo "  - Admin DB Name : admin_db"
echo "  - Client DB Name: client_db"
echo "  - App Username  : portal_user"
echo "  - App Password  : portal_password"
echo "  - Root Password : root_secret_password"
echo "------------------------------------------------------------------"
echo "  SEEDED LOGIN CREDENTIALS"
echo "  1. SUPER ADMIN  -> Email: superadmin@portal.com | Pass: Super@123"
echo "  2. ADMIN        -> Email: admin@portal.com      | Pass: Admin@123"
echo "  3. CLIENT USER  -> Email: client@portal.com     | Pass: Client@123"
echo "  4. CLIENT USER  -> Email: asha.patel@portal.com | Pass: Asha@123"
echo "  5. CLIENT USER  -> Email: rohan.desai@portal.com | Pass: Rohan@123"
echo "=================================================================="
