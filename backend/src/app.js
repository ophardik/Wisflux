const express = require("express");
const cors = require("cors");
const { healthRouter } = require("./routes/health.routes");

function createApp(clientUrl) {
  const app = express();

  app.use(cors({ origin: clientUrl }));
  app.use(express.json());

  app.use("/health", healthRouter);

  return app;
}

module.exports = { createApp };
