
const pool = require("./config/db");
const bcrypt = require("bcryptjs");

async function resetAdminPassword() {
  try {
    const email = "admin@company.com";
    const newPassword = "Admin@123";

    const hashedPassword = await bcrypt.hash(newPassword, 10);

    const result = await pool.query(
      `UPDATE users
       SET password = $1
       WHERE email = $2 AND role = 'admin'
       RETURNING id, name, email, role`,
      [hashedPassword, email]
    );

    if (result.rows.length === 0) {
      console.log("Admin account not found.");
    } else {
      console.log("Admin password reset successfully:");
      console.log(result.rows[0]);
      console.log("Temporary password: Admin@123");
    }
  } catch (error) {
    console.error("Password reset failed:", error.message);
  } finally {
    await pool.end();
  }
}

resetAdminPassword();
