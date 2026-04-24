function healthCheckController(_req, res) {
  return res.status(200).json({
    ok: true,
    uptime: process.uptime(),
    timestamp: new Date().toISOString(),
  });
}

module.exports = { healthCheckController };
