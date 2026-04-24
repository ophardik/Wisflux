const mongoose = require("mongoose");
const { logger } = require("../utils/logger");

let isDbConnected = false;

async function connectDatabase(mongoUri) {
  if (!mongoUri) {
    logger.warn("MONGO_URI not provided. Running with in-memory persistence fallback.");
    return;
  }

  try {
    await mongoose.connect(mongoUri);
    isDbConnected = true;
    logger.info("MongoDB connected");
  } catch (error) {
    isDbConnected = false;
    logger.error("MongoDB connection failed. Running with in-memory persistence fallback.", error.message);
  }
}

function getDbConnectionState() {
  return isDbConnected;
}

module.exports = {
  connectDatabase,
  getDbConnectionState,
};
