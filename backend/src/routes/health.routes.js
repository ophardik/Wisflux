const express = require("express");
const { healthCheckController } = require("../controllers/health.controller");

const healthRouter = express.Router();

healthRouter.get("/", healthCheckController);

module.exports = { healthRouter };
