const pool = require("../config/db");

const deleteUser = async (req, res) => {
  const userId = Number(req.params.id);
  const adminId = Number(req.user.id);

  if (!Number.isInteger(userId) || userId <= 0) {
    return res.status(400).json({ message: "Invalid user ID." });
  }

  if (userId === adminId) {
    return res.status(400).json({
      message: "You cannot delete your own account.",
    });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    // Lock the account row while deletion is in progress.
    const userResult = await client.query(
      `SELECT id, role FROM users WHERE id = $1 FOR UPDATE`,
      [userId]
    );

    if (userResult.rows.length === 0) {
      await client.query("ROLLBACK");
      return res.status(404).json({ message: "User not found." });
    }

    // Do not allow deleting another Admin account through this endpoint.
    if (
      String(userResult.rows[0].role || "").toLowerCase() === "admin"
    ) {
      await client.query("ROLLBACK");
      return res.status(403).json({
        message: "Admin accounts cannot be deleted through this endpoint.",
      });
    }

    // Delete monthly report entries belonging to this user.
    // Verify that the actual foreign-key column is employee_id.
    await client.query(
      `DELETE FROM monthly_report_entries WHERE employee_id = $1`,
      [userId]
    );

    // Delete tasks assigned to this user.
    // Verify that the actual assignment column is assigned_to.
    await client.query(
      `DELETE FROM tasks WHERE assigned_to = $1`,
      [userId]
    );

    // Finally delete the user.
    await client.query(`DELETE FROM users WHERE id = $1`, [userId]);

    await client.query("COMMIT");

    return res.status(200).json({
      message: "User and related records deleted successfully.",
      deletedUserId: userId,
    });
  } catch (error) {
    await client.query("ROLLBACK");
    console.error("Delete user error:", error);

    if (error.code === "23503") {
      return res.status(409).json({
        message:
          "This account has other linked records. Identify and handle those references before deleting the account.",
      });
    }

    return res.status(500).json({
      message: "Failed to delete account. No changes were committed.",
    });
  } finally {
    client.release();
  }
};


// Get all users
const getUsers = async (req, res) => {
  try {
    const result = await pool.query(`
      SELECT
        id,
        name,
        email,
        role,
        department_id,
        designation,
        manager_id,
        created_at
      FROM users
      ORDER BY id ASC
    `);

    res.json({
      users: result.rows,
    });
  } catch (error) {
    console.error("Get users error:", error);

    res.status(500).json({
      message: "Failed to fetch users",
    });
  }
};


// Get single user
const getUserById = async (req, res) => {
  try {
    const { id } = req.params;

    const result = await pool.query(
      `
      SELECT
        id,
        name,
        email,
        role,
        department_id,
        designation,
        manager_id,
        created_at
      FROM users
      WHERE id = $1
      `,
      [id]
    );

    if (result.rows.length === 0) {
      return res.status(404).json({
        message: "User not found",
      });
    }

    res.json({
      user: result.rows[0],
    });
  } catch (error) {
    console.error("Get user error:", error);

    res.status(500).json({
      message: "Failed to fetch user",
    });
  }
};



module.exports = {
  getUsers,
  getUserById,
  deleteUser
};