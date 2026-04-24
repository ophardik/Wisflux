const http = require("http");
const { Server } = require("socket.io");
const { env } = require("./config/env");
const { connectDatabase, getDbConnectionState } = require("./config/database");
const { WORD_DICTIONARY } = require("./config/constants");
const { RoundRepository } = require("./repositories/round.repository");
const { GameService } = require("./services/game.service");
const { registerGameSocket } = require("./sockets/game.socket");
const { createApp } = require("./app");
const { logger } = require("./utils/logger");

const app = createApp(env.clientUrl);

const server = http.createServer(app);
const io = new Server(server, {
  cors: { origin: env.clientUrl },
});

const roundRepository = new RoundRepository(getDbConnectionState);
const gameService = new GameService({
  io,
  config: env,
  words: WORD_DICTIONARY,
  roundRepository,
});
registerGameSocket(io, gameService);

async function startServer() {
  await connectDatabase(env.mongoUri);
  server.listen(env.port, () => {
    logger.info(`Hidden Word Duel backend listening on ${env.port}`);
  });
}

startServer();
