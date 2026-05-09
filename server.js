const express = require("express");
const bodyParser = require("body-parser");
const sqlite3 = require("sqlite3").verbose();
const session = require("express-session");
const fs = require("fs");
const path = require("path");

const app = express();
const PORT = process.env.PORT || 3000;

// ─── Middleware ───────────────────────────────────────────────────────────────
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, "public")));
app.use(
  session({
    secret: "iot-workshop-secret-2026",
    resave: false,
    saveUninitialized: false,
    cookie: { maxAge: 1000 * 60 * 60 * 2 }, // 2 hours
  })
);

// ─── SQLite Database Setup ────────────────────────────────────────────────────
const db = new sqlite3.Database("data.db", (err) => {
  if (err) console.error("DB Error:", err.message);
  else console.log("Connected to SQLite database.");
});

db.serialize(() => {
  db.run(`CREATE TABLE IF NOT EXISTS users (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    name TEXT,
    email TEXT UNIQUE,
    password TEXT
  )`);

  db.run(`CREATE TABLE IF NOT EXISTS sensor_data (
    id INTEGER PRIMARY KEY AUTOINCREMENT,
    temperature TEXT,
    humidity TEXT,
    time TEXT,
    date TEXT
  )`);
});

// ─── Helper: Get IST time & date ──────────────────────────────────────────────
function getISTDateTime() {
  const now = new Date();
  const istOffset = 5.5 * 60 * 60 * 1000;
  const ist = new Date(now.getTime() + istOffset);

  let hours = ist.getUTCHours();
  const minutes = String(ist.getUTCMinutes()).padStart(2, "0");
  const ampm = hours >= 12 ? "PM" : "AM";
  hours = hours % 12 || 12;
  const timeStr = `${hours}:${minutes} ${ampm}`;

  const day = String(ist.getUTCDate()).padStart(2, "0");
  const month = String(ist.getUTCMonth() + 1).padStart(2, "0");
  const year = ist.getUTCFullYear();
  const dateStr = `${day}-${month}-${year}`;

  return { time: timeStr, date: dateStr };
}

// ─── Auth middleware ──────────────────────────────────────────────────────────
function requireLogin(req, res, next) {
  if (req.session && req.session.user) return next();
  res.redirect("/");
}

// ─── Routes ───────────────────────────────────────────────────────────────────

// Serve login page at root
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "index.html"));
});

// Serve dashboard (protected)
app.get("/dashboard", requireLogin, (req, res) => {
  res.sendFile(path.join(__dirname, "public", "dashboard.html"));
});

// POST /register
app.post("/register", (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res.status(400).json({ error: "All fields are required." });

  db.run(
    "INSERT INTO users (name, email, password) VALUES (?, ?, ?)",
    [name, email, password],
    function (err) {
      if (err) return res.status(400).json({ error: "Email already exists." });
      res.json({ message: "Registered successfully!" });
    }
  );
});

// POST /login
app.post("/login", (req, res) => {
  const { email, password } = req.body;
  db.get(
    "SELECT * FROM users WHERE email = ? AND password = ?",
    [email, password],
    (err, user) => {
      if (err || !user)
        return res.status(401).json({ error: "Invalid email or password." });
      req.session.user = { id: user.id, name: user.name, email: user.email };
      res.json({ message: "Login successful!", name: user.name });
    }
  );
});

// GET /logout
app.get("/logout", (req, res) => {
  req.session.destroy();
  res.redirect("/");
});

// GET /session-user — return logged in user info
app.get("/session-user", requireLogin, (req, res) => {
  res.json({ name: req.session.user.name });
});

// POST /save-data (IoT device sends data here)
app.post("/save-data", (req, res) => {
  const { temperature, humidity } = req.body;
  if (!temperature || !humidity)
    return res.status(400).json({ error: "temperature and humidity required" });

  const { time, date } = getISTDateTime();
  db.run(
    "INSERT INTO sensor_data (temperature, humidity, time, date) VALUES (?, ?, ?, ?)",
    [temperature, humidity, time, date],
    function (err) {
      if (err) return res.status(500).json({ error: "Failed to save data." });
      res.json({ message: "Data saved!", id: this.lastID });
    }
  );
});

// GET /data — all records
app.get("/data", requireLogin, (req, res) => {
  db.all("SELECT * FROM sensor_data ORDER BY id DESC", [], (err, rows) => {
    if (err) return res.status(500).json({ error: "Failed to fetch data." });
    res.json(rows);
  });
});

// GET /latest — most recent record
app.get("/latest", requireLogin, (req, res) => {
  db.get(
    "SELECT * FROM sensor_data ORDER BY id DESC LIMIT 1",
    [],
    (err, row) => {
      if (err) return res.status(500).json({ error: "Failed to fetch data." });
      res.json(row || {});
    }
  );
});

// DELETE /delete/:id
app.delete("/delete/:id", requireLogin, (req, res) => {
  const { id } = req.params;
  db.run("DELETE FROM sensor_data WHERE id = ?", [id], function (err) {
    if (err) return res.status(500).json({ error: "Failed to delete." });
    res.json({ message: "Record deleted." });
  });
});

// POST /save-text — save LCD text to lcd.txt
app.post("/save-text", requireLogin, (req, res) => {
  let { text } = req.body;
  if (!text) return res.status(400).json({ error: "Text is required." });
  text = text.substring(0, 16); // max 16 chars
  fs.writeFile("lcd.txt", text, "utf8", (err) => {
    if (err) return res.status(500).json({ error: "Failed to save text." });
    res.json({ message: "LCD text saved!", text });
  });
});

// ─── Start server ─────────────────────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`IoT Workshop server running on port ${PORT}`);
});
