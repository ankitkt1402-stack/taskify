const pool = require("../config/db");

const PREVIOUS_TASK_EDITING_KEY = "employees_can_edit_previous_tasks";
let initialization;

async function ensureSettingsTable() {
  if (!initialization) {
    initialization = pool
      .query(`
        CREATE TABLE IF NOT EXISTS portal_settings (
          setting_key TEXT PRIMARY KEY,
          setting_value BOOLEAN NOT NULL,
          updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
          updated_by BIGINT
        )
      `)
      .then(() =>
        pool.query(
          `INSERT INTO portal_settings (setting_key, setting_value)
           VALUES ($1, FALSE)
           ON CONFLICT (setting_key) DO NOTHING`,
          [PREVIOUS_TASK_EDITING_KEY]
        )
      )
      .then(() => undefined)
      .catch((error) => {
        initialization = undefined;
        throw error;
      });
  }

  await initialization;
}

async function getPreviousTaskEditingEnabled() {
  await ensureSettingsTable();

  const result = await pool.query(
    `SELECT setting_value
     FROM portal_settings
     WHERE setting_key = $1`,
    [PREVIOUS_TASK_EDITING_KEY]
  );

  if (result.rows.length === 0) {
    throw new Error("Previous-task editing setting was not initialized.");
  }

  return result.rows[0].setting_value;
}

async function setPreviousTaskEditingEnabled(enabled, adminId) {
  await ensureSettingsTable();

  const result = await pool.query(
    `INSERT INTO portal_settings (
       setting_key,
       setting_value,
       updated_by,
       updated_at
     )
     VALUES ($1, $2, $3, CURRENT_TIMESTAMP)
     ON CONFLICT (setting_key)
     DO UPDATE SET
       setting_value = EXCLUDED.setting_value,
       updated_by = EXCLUDED.updated_by,
       updated_at = CURRENT_TIMESTAMP
     RETURNING setting_value`,
    [PREVIOUS_TASK_EDITING_KEY, enabled, adminId]
  );

  return result.rows[0].setting_value;
}

module.exports = {
  getPreviousTaskEditingEnabled,
  setPreviousTaskEditingEnabled,
};
