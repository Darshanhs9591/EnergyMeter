const express = require("express");
const router = express.Router();

const {
  addSensorData,
  getLiveData,
  getHistory,
  getAllSockets
} = require("../controllers/sensorController");

/* POST: ESP32 */
router.post("/", addSensorData);

/* GET: dashboard */
router.get("/all", getAllSockets);

/* GET: live */
router.get("/live", getLiveData);

/* ✅ FIXED: history per socket */
router.get("/history/:socketId", getHistory);

module.exports = router;