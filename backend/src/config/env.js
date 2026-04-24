const dotenv = require("dotenv");

dotenv.config();

const env = {
  port: Number(process.env.PORT || 4000),
  clientUrl: process.env.CLIENT_URL || "http://localhost:4200",
  mongoUri: process.env.MONGO_URI || "",
  tickSeconds: Number(process.env.TICK_SECONDS || 5),
  roundsToWin: Number(process.env.ROUNDS_TO_WIN || 3),
  disconnectGraceMs: Number(process.env.DISCONNECT_GRACE_MS || 4000),
  interRoundDelayMs: Number(process.env.INTER_ROUND_DELAY_MS || 2500),
};

module.exports = { env };
