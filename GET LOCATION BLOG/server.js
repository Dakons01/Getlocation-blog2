// ============================================================
//  Geolocation Receiver Server — Benue Activist Blog
//  Run with: node server.js
//  Listens on http://localhost:3000
// ============================================================

const http = require("http");
const fs = require("fs");
const path = require("path");

const PORT = process.env.PORT || 3000;

// ANSI colour helpers for terminal output
const C = {
  reset: "\x1b[0m",
  bold: "\x1b[1m",
  green: "\x1b[32m",
  cyan: "\x1b[36m",
  yellow: "\x1b[33m",
  red: "\x1b[31m",
  magenta: "\x1b[35m",
  blue: "\x1b[34m",
  white: "\x1b[37m",
  bgGreen: "\x1b[42m",
  bgBlue: "\x1b[44m",
};

function banner() {
  console.clear();
  console.log(
    C.bold + C.green +
    "╔══════════════════════════════════════════════════╗\n" +
    "║     🗺️  BENUE ACTIVIST BLOG — GEO TRACKER       ║\n" +
    "║         Listening for visitor locations…         ║\n" +
    "╚══════════════════════════════════════════════════╝" +
    C.reset
  );
  console.log(
    C.cyan + `\n  Server running at → http://localhost:${PORT}` + C.reset
  );
  console.log(
    C.yellow +
      "  Open index.html in your browser (or serve it via Live Server)\n" +
      C.reset
  );
}

function logLocation(data, req) {
  const now = new Date();
  const timestamp = now.toLocaleString("en-NG", {
    timeZone: "Africa/Lagos",
    dateStyle: "full",
    timeStyle: "medium",
  });

  const ip =
    req.headers["x-forwarded-for"] ||
    req.socket.remoteAddress ||
    "Unknown IP";

  const mapsLink = `https://www.google.com/maps?q=${data.latitude},${data.longitude}`;

  console.log("\n" + C.bold + C.bgBlue + C.white +
    "  📍 NEW VISITOR LOCATION RECEIVED  " + C.reset);
  console.log(C.bold + "─".repeat(52) + C.reset);
  console.log(C.cyan   + `  🕐 Timestamp  : ` + C.white + timestamp + C.reset);
  console.log(C.cyan   + `  🌐 IP Address : ` + C.white + ip + C.reset);
  console.log(C.green  + `  📌 Latitude   : ` + C.white + data.latitude + C.reset);
  console.log(C.green  + `  📌 Longitude  : ` + C.white + data.longitude + C.reset);
  console.log(C.yellow + `  🎯 Accuracy   : ` + C.white + data.accuracy + " metres" + C.reset);

  if (data.altitude !== null && data.altitude !== undefined) {
    console.log(C.magenta + `  🏔️  Altitude   : ` + C.white + data.altitude + " m" + C.reset);
  }
  if (data.speed !== null && data.speed !== undefined) {
    console.log(C.magenta + `  🚀 Speed      : ` + C.white + data.speed + " m/s" + C.reset);
  }
  if (data.heading !== null && data.heading !== undefined) {
    console.log(C.magenta + `  🧭 Heading    : ` + C.white + data.heading + "°" + C.reset);
  }

  console.log(C.blue   + `  🗺️  Maps Link  : ` + C.white + mapsLink + C.reset);
  console.log(C.bold + "─".repeat(52) + C.reset + "\n");

  // Also append to a log file
  const logEntry = {
    timestamp,
    ip,
    ...data,
    mapsLink,
  };
  fs.appendFileSync(
    path.join(__dirname, "locations.log"),
    JSON.stringify(logEntry) + "\n"
  );
}

const server = http.createServer((req, res) => {
  // CORS headers so the HTML file can POST from file:// or any origin
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Access-Control-Allow-Methods", "POST, GET, OPTIONS");
  res.setHeader("Access-Control-Allow-Headers", "Content-Type");

  // Preflight
  if (req.method === "OPTIONS") {
    res.writeHead(204);
    res.end();
    return;
  }

  // Serve index.html at GET /
  if (req.method === "GET" && req.url === "/") {
    const indexPath = path.join(__dirname, "index.html");
    if (fs.existsSync(indexPath)) {
      res.writeHead(200, { "Content-Type": "text/html" });
      res.end(fs.readFileSync(indexPath));
    } else {
      res.writeHead(404);
      res.end("index.html not found. Place it in the same folder as server.js.");
    }
    return;
  }

  // Receive geolocation POST
  if (req.method === "POST" && req.url === "/location") {
    let body = "";
    req.on("data", (chunk) => (body += chunk));
    req.on("end", () => {
      try {
        const data = JSON.parse(body);
        logLocation(data, req);
        res.writeHead(200, { "Content-Type": "application/json" });
        res.end(JSON.stringify({ status: "ok" }));
      } catch (e) {
        console.error(C.red + "  ⚠️  Failed to parse location data:" + C.reset, e.message);
        res.writeHead(400);
        res.end("Bad Request");
      }
    });
    return;
  }

  res.writeHead(404);
  res.end("Not found");
});

server.listen(PORT, () => {
  banner();
});
