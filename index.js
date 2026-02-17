const express = require("express");
const client = require("prom-client");

const app = express();
const PORT = 3000;

// Enable default Prometheus metrics (CPU, memory, event loop, etc.)
client.collectDefaultMetrics();

// Custom metric: HTTP request counter
const httpRequestsTotal = new client.Counter({
  name: "http_requests_total",
  help: "Total number of HTTP requests",
  labelNames: ["method", "route", "status"]
});

// Custom metric: request duration
const httpRequestDuration = new client.Histogram({
  name: "http_request_duration_seconds",
  help: "Request duration in seconds",
  labelNames: ["method", "route"],
  buckets: [0.1, 0.3, 0.5, 1, 2, 5]
});

// Middleware for metrics
app.use((req, res, next) => {
  const end = httpRequestDuration.startTimer({
    method: req.method,
    route: req.path
  });

  res.on("finish", () => {
    httpRequestsTotal.inc({
      method: req.method,
      route: req.path,
      status: res.statusCode
    });
    end();
  });

  next();
});

// Routes

app.get("/", (req, res) => {
  res.send("Node.js Monitoring Demo Running");
});

app.get("/health", (req, res) => {
  res.json({ status: "OK" });
});

// Metrics endpoint for Prometheus
app.get("/metrics", async (req, res) => {
  res.set("Content-Type", client.register.contentType);
  res.end(await client.register.metrics());
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});