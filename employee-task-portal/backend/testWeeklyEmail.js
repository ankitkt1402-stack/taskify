require("dotenv").config();

const { sendTestEmail } = require("./services/weeklyReport");

sendTestEmail()
  .then(() => {
    console.log("Email test successful.");
    process.exit(0);
  })
  .catch((error) => {
    console.error("Email test failed:", error.message);
    process.exit(1);
  });