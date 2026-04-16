const db = require("../config/firebase");

const THRESHOLD = 5;

// 🔥 GLOBAL REAL-TIME STORAGE
let latestData = {
  1: null,
  2: null,
  3: null,
  4: null,
};

// 📥 Save sensor data (ESP32)
exports.addSensorData = async (req, res) => {
  try {
    const { socketId = 1, voltage, current, power, energy } = req.body;

    const userId = req.user?.id || "defaultUser";

    let status = "normal";

    if (current > THRESHOLD) {
      status = "overload";
      console.log("⚠ Overload:", current);
    }

    // 🔥 STORE REAL-TIME DATA
latestData[socketId] = {
  socketId: Number(socketId),
  label: `SOCKET ${socketId}`,
  voltage: Number(voltage),
  current: Number(current),
  power: Number(power),
  energy: Number(energy),
  status: true,
};

console.log("⚡ Live Stored:", latestData[socketId]);

// ✅ DEBUG HERE 👇
console.log("🔥 FIREBASE SAVE:", {
  socketId,
  voltage,
  current,
  power,
  energy
});

// ✅ Save to Firebase
await db.collection("sensorData").add({
  userId,
  socketId: Number(socketId),     // ✅ FIX
  voltage: Number(voltage),       // ✅ FIX
  current: Number(current),       // ✅ FIX
  power: Number(power),           // ✅ FIX
  energy: Number(energy),         // ✅ FIX
  status,
  timestamp: new Date(),
});

    res.json({ success: true });

  } catch (err) {
    console.error("Add Sensor Error:", err);
    res.status(500).send("Error saving data");
  }
};


// 📊 GET ALL SOCKETS (MAIN DASHBOARD)
exports.getAllSockets = (req, res) => {
  const sockets = [];

  for (let i = 1; i <= 4; i++) {
    if (i === 1 && latestData[1]) {
      sockets.push(latestData[1]); // ✅ REAL
    } else {
      sockets.push({
        socketId: i,
        label: `SOCKET ${i}`,
        voltage: 0,
        current: 0,
        power: 0,
        energy: 0,
        status: false,
      });
    }
  }

  res.json(sockets);
};


// ⚡ GET LIVE DATA (DETAIL PAGE — FIXED 🔥)
exports.getLiveData = (req, res) => {
  const id = parseInt(req.query.socket);

  if (latestData[id]) {
    return res.json(latestData[id]); // ✅ REAL-TIME
  }

  return res.json({
    socketId: id,
    voltage: 0,
    current: 0,
    power: 0,
    energy: 0,
    status: false,
  });
};


exports.getHistory = async (req, res) => {
  try {
    const socketId = Number(req.params.socketId);

    console.log("📊 Query socketId:", socketId, typeof socketId);

    const userId = "defaultUser";
    const range = req.query.range || "24h";

    let hours = 24;
    if (range === "7d") hours = 24 * 7;
    if (range === "30d") hours = 24 * 30;

    const startTime = new Date(Date.now() - hours * 60 * 60 * 1000);

    const snapshot = await db
      .collection("sensorData")
      .where("userId", "==", userId)
      .where("socketId", "==", socketId) // 🔥 MUST MATCH TYPE
      .where("timestamp", ">=", startTime)
      .orderBy("timestamp", "asc")
      .get();

    const data = snapshot.docs.map(doc => {
      const d = doc.data();
      return {
        ...d,
        timestamp: d.timestamp?.toDate?.() || d.timestamp
      };
    });

    console.log("📊 History fetched:", data.length);

    res.json(data);

  } catch (err) {
    console.error("History Error:", err);
    res.status(500).send("Error fetching history");
  }
};