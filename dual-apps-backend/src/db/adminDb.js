import mysql from "mysql2/promise";

// Admin database pool (ADMIN_DB_URL). Never query clientDb through this pool.
// decimalNumbers: DECIMAL columns come back as numbers instead of strings.
const adminDb = mysql.createPool({ uri: process.env.ADMIN_DB_URL, decimalNumbers: true });

export default adminDb;
