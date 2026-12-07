const {
  getPreviousTaskEditingEnabled,
  setPreviousTaskEditingEnabled,
} = require("../services/portalSettings");

const getPreviousTaskEditingSetting = async (req, res) => {
  try {
    const enabled = await getPreviousTaskEditingEnabled();
    return res.json({ enabled });
  } catch (error) {
    console.error("Get previous-task editing setting error:", error);
    return res.status(500).json({
      message: "Failed to load the previous-task editing setting.",
    });
  }
};

const updatePreviousTaskEditingSetting = async (req, res) => {
  const { enabled } = req.body;

  if (typeof enabled !== "boolean") {
    return res.status(400).json({
      message: "The enabled value must be true or false.",
    });
  }

  try {
    const savedValue = await setPreviousTaskEditingEnabled(
      enabled,
      req.user.id
    );

    return res.json({
      enabled: savedValue,
      message: savedValue
        ? "Employees can now edit their previous tasks."
        : "Editing previous tasks is now disabled for employees.",
    });
  } catch (error) {
    console.error("Update previous-task editing setting error:", error);
    return res.status(500).json({
      message: "Failed to update the previous-task editing setting.",
    });
  }
};

module.exports = {
  getPreviousTaskEditingSetting,
  updatePreviousTaskEditingSetting,
};
