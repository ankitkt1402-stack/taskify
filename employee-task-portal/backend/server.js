const express = require("express");
const cors = require("cors");
require("dotenv").config();

require("./services/weeklyReport");

const userRoutes = require("./routes/userRoutes");
const authRoutes = require("./routes/authRoutes");
const taskRoutes = require("./routes/taskRoutes");
const weeklyReportRoutes = require("./routes/weeklyReportRoutes");
const monthlyReportRoutes = require("./routes/monthlyReportRoutes"); 
const settingsRoutes = require("./routes/settingsRoutes");


const app = express();


app.use(cors());
app.use(express.json());

app.get("/", (req, res) => {
  res.json({
    message: "Employee Task Portal API is running",
  });
});

app.use("/api/users", userRoutes);
app.use("/api/auth", authRoutes);
app.use("/api/tasks", taskRoutes);
app.use("/api/weekly-report",weeklyReportRoutes);
app.use("/api/monthly-report", monthlyReportRoutes);
app.use("/api/settings", settingsRoutes);




const PORT = process.env.PORT || 5000;
const HOST = process.env.HOST || "0.0.0.0";

app.listen(PORT, HOST, () => {
  console.log(`Server running on http://${HOST}:${PORT}`);
});