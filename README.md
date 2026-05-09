# IoT Workshop Application 2026

A beginner-friendly full-stack IoT web application built with:
- **Frontend**: HTML + Tailwind CSS (CDN)
- **Backend**: Node.js + Express
- **Database**: SQLite (file-based)

---

## 📁 Project Structure

```
iot-workshop/
├── public/
│   ├── index.html       ← Login Page
│   ├── register.html    ← Register Page
│   └── dashboard.html   ← Main Dashboard
├── server.js            ← Backend (Express)
├── package.json
└── README.md
```

---

## 🚀 Quick Start

### 1. Install dependencies
```bash
npm install
```

### 2. Start the server
```bash
npm start
```

### 3. Open in browser
```
http://localhost:3000
```

---

## 📡 API Endpoints

| Method | Endpoint | Description |
|--------|----------|-------------|
| POST | `/register` | Register new user |
| POST | `/login` | Login user |
| GET | `/logout` | Logout user |
| GET | `/dashboard` | Dashboard (protected) |
| POST | `/save-data` | Save IoT sensor data |
| GET | `/data` | Get all sensor records |
| GET | `/latest` | Get latest reading |
| DELETE | `/delete/:id` | Delete a record |
| POST | `/save-text` | Save LCD text to lcd.txt |

---

## 📟 Sending Sensor Data (IoT Device / Postman)

```bash
curl -X POST http://localhost:3000/save-data \
  -H "Content-Type: application/json" \
  -d '{"temperature": "28.5", "humidity": "65"}'
```

Or from an ESP8266/ESP32, send an HTTP POST to `/save-data` with JSON body.

---

## 🌐 Deploy to Render

1. Push project to GitHub
2. Create a new **Web Service** on [render.com](https://render.com)
3. Set:
   - **Build command**: `npm install`
   - **Start command**: `npm start`
4. Done! Render auto-detects `process.env.PORT`

---

## 🕒 Timezone

All timestamps use **Asia/Kolkata (IST, +5:30)** timezone.

---

## ✅ Features

- User registration & login with sessions
- Real-time sensor data display (auto-refresh every 5 seconds)
- LCD text sender (saves to `lcd.txt`)
- Full data table with delete functionality
- Render.com deployment ready
