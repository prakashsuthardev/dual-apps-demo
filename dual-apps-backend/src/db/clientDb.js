import mysql from "mysql2/promise";

// Client database pool (CLIENT_DB_URL). Never query adminDb through this pool.
// decimalNumbers: DECIMAL columns come back as numbers instead of strings.
const clientDb = mysql.createPool({ uri: process.env.CLIENT_DB_URL, decimalNumbers: true });

export default clientDb;
