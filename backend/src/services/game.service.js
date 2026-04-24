const {
  pickRandomWord,
  buildMaskedWord,
  getHiddenIndexes,
  pickRandomIndex,
} = require("../utils/word.util");
const { logger } = require("../utils/logger");

class GameService {
  constructor({ io, config, words, roundRepository }) {
    this.io = io;
    this.config = config;
    this.words = words;
    this.roundRepository = roundRepository;
    this.matches = new Map();
    this.waitingQueue = [];
  }

 
  handleJoinLobby(socket, username) {
    if (socket.data.lobbyJoinLocked) {
      console.log("Join attempt rejected due to lobby lock for socket", socket.id);
      this.#emitLobbySnapshot(socket);
      return;
    }

    const existing = this.matches.get(socket.data.roomId);
    if (existing && (existing.status === "ongoing" || existing.status === "completed")) {
      console.log("Join attempt rejected due to existing match for socket", socket.id);
      this.#emitLobbySnapshot(socket);
      return;
    }

    if (socket.data.lobbyState === "queued") {
      console.log("Join attempt rejected due to queued state for socket", socket.id);
      const queuedEntry = this.waitingQueue.find((entry) => entry.socket.id === socket.id);
      if (queuedEntry) {
        socket.emit("lobbyUpdate", {
          roomId: "waiting",
          players: [
            { playerId: queuedEntry.player.playerId, username: queuedEntry.player.username },
          ],
        });
      }
      return;
    }

    const playerId = socket.id;
    const player = {
      playerId,
      username: String(username || "").trim() || `Player-${playerId.slice(0, 4)}`,
      socketId: socket.id,
    };

    socket.data.playerId = playerId;
    socket.data.lobbyState = "queued";
    this.waitingQueue.push({ socket, player });

    socket.emit("lobbyUpdate", {
      roomId: "waiting",
      players: [{ playerId: player.playerId, username: player.username }],
    });
    logger.info(`Player queued for match: ${player.username} (${playerId}). Queue size ${this.waitingQueue.length}.`);

    if (this.waitingQueue.length < 2) {
      return;
    }

    const first = this.waitingQueue.shift();
    const second = this.waitingQueue.shift();
    if (!first || !second) {
      return;
    }
   console.log("Starting match for players", first.player.username, "and", second.player.username);
    this.#startMatchForPair(first, second);
  }


  #startMatchForPair(a, b) {
    const roomId = `room-${Date.now()}`;
    const players = [a.player, b.player];

    for (const entry of [a, b]) {
      entry.socket.data.lobbyState = "matched";
      entry.socket.data.lobbyJoinLocked = true;
      entry.socket.data.roomId = roomId;
      entry.socket.join(roomId);
    }

    this.io.to(roomId).emit("lobbyUpdate", {
      roomId,
      players: players.map((p) => ({ playerId: p.playerId, username: p.username })),
    });

    logger.info(`Match room ready: ${roomId} with ${players.map((p) => p.username).join(" vs ")}`);
    this.#createMatch(roomId, players);
  }

  #emitLobbySnapshot(socket) {
    const roomId = socket.data.roomId;
    if (!roomId) {
      return;
    }
    const match = this.matches.get(roomId);
    if (match) {
      socket.emit("lobbyUpdate", {
        roomId,
        players: match.players.map((p) => ({ playerId: p.playerId, username: p.username })),
      });
    }
  }

  async handleSubmitGuess(socket, payload) {
    const roomId = socket.data.roomId;
    if (!roomId) return;

    const match = this.matches.get(roomId);
    if (!match || match.status !== "ongoing" || !match.currentRound) return;

    const { roundId, guessText } = payload || {};
    const round = match.currentRound;
    if (round.roundId !== roundId) {
      socket.emit("guessRejected", { reason: "Invalid round id." });
      return;
    }

    if (!round.activeWindow || Date.now() > match.tickEndsAt) {
      socket.emit("guessRejected", { reason: "Late submission." });
      return;
    }

    const tickSet = round.guessesByTick[round.tickNumber];
    const playerId = socket.data.playerId;
    if (tickSet.has(playerId)) {
      socket.emit("guessRejected", { reason: "Only one guess per tick." });
      return;
    }

    tickSet.add(playerId);
    const normalizedGuess = String(guessText || "").trim().toLowerCase();
    if (!normalizedGuess) return;

    if (normalizedGuess !== round.word.toLowerCase()) {
      this.io.to(roomId).emit("guessAccepted", {
        playerId,
        isCorrect: false,
        tickNumber: round.tickNumber,
      });
      return;
    }

    this.io.to(roomId).emit("guessAccepted", {
      playerId,
      isCorrect: true,
      revealedWord: round.word,
      tickNumber: round.tickNumber,
    });

    round.activeWindow = false;
    await this.#finishRound(match, playerId);
  }

  async handleDisconnect(socket) {
    if (socket.data.lobbyState === "queued") {
      this.waitingQueue = this.waitingQueue.filter((entry) => entry.socket.id !== socket.id);
      delete socket.data.lobbyState;
      logger.info(`Removed ${socket.id} from matchmaking queue. Remaining ${this.waitingQueue.length}.`);
      return;
    }

    const roomId = socket.data.roomId;
    if (!roomId) return;
    const match = this.matches.get(roomId);
    if (!match) return;

    if (match.status === "ongoing") {
      const disconnected = match.players.find((p) => p.socketId === socket.id);
      if (!disconnected) return;

      const remaining = match.players.find((p) => p.socketId !== socket.id);
      this.io.to(roomId).emit("playerDisconnected", { playerId: disconnected.playerId });

      match.disconnectTimers[disconnected.playerId] = setTimeout(async () => {
        if (match.status === "ongoing" && remaining) {
          await this.#finishRound(match, remaining.playerId);
        }
      }, this.config.disconnectGraceMs);
    }
  }

  #createMatch(roomId, players) {
    const scores = {};
    players.forEach((p) => {
      scores[p.playerId] = 0;
    });

    const match = {
      roomId,
      players,
      scores,
      roundNumber: 0,
      status: "ongoing",
      currentRound: null,
      tickTimer: null,
      tickEndsAt: 0,
      disconnectTimers: {},
    };
    this.matches.set(roomId, match);
    this.#startRound(match);
  }

  #stopTick(match) {
    if (!match.tickTimer) return;
    clearTimeout(match.tickTimer);
    match.tickTimer = null;
  }

  #startRound(match) {
    if (match.status !== "ongoing") return;

    match.roundNumber += 1;
    const word = pickRandomWord(this.words);
    const revealedTiles = Array.from({ length: word.length }, () => false);

    match.currentRound = {
      roundId: `${match.roomId}-round-${match.roundNumber}`,
      roundNumber: match.roundNumber,
      word,
      revealedTiles,
      guessesByTick: {},
      tickNumber: 0,
      activeWindow: false,
    };

    this.io.to(match.roomId).emit("startRound", {
      roundId: match.currentRound.roundId,
      roundNumber: match.roundNumber,
      wordLength: word.length,
      scores: match.scores,
    });

    this.#startTick(match);
  }

  #startTick(match) {
    const round = match.currentRound;
    if (!round || match.status !== "ongoing") return;

    round.tickNumber += 1;
    round.activeWindow = true;
    round.guessesByTick[round.tickNumber] = new Set();
    match.tickEndsAt = Date.now() + this.config.tickSeconds * 1000;

    this.io.to(match.roomId).emit("tickStart", {
      roundId: round.roundId,
      tickNumber: round.tickNumber,
      tickSeconds: this.config.tickSeconds,
      maskedWord: buildMaskedWord(round.word, round.revealedTiles),
      tickEndsAt: match.tickEndsAt,
    });

    this.#stopTick(match);
    match.tickTimer = setTimeout(() => this.#onTickEnd(match), this.config.tickSeconds * 1000);
  }

  async #onTickEnd(match) {
    const round = match.currentRound;
    if (!round || match.status !== "ongoing") return;

    round.activeWindow = false;
    this.io.to(match.roomId).emit("tickEnd", {
      roundId: round.roundId,
      tickNumber: round.tickNumber,
    });

    const hiddenIndexes = getHiddenIndexes(round.revealedTiles);
    if (hiddenIndexes.length === 0) {
      await this.#finishRound(match, null);
      return;
    }

    const revealIndex = pickRandomIndex(hiddenIndexes);
    round.revealedTiles[revealIndex] = true;

    this.io.to(match.roomId).emit("revealTile", {
      roundId: round.roundId,
      index: revealIndex,
      letter: round.word[revealIndex],
      maskedWord: buildMaskedWord(round.word, round.revealedTiles),
    });

    if (round.revealedTiles.every(Boolean)) {
      await this.#finishRound(match, null);
      return;
    }

    setTimeout(() => this.#startTick(match), 500);
  }

  async #finishRound(match, winnerId) {
    const round = match.currentRound;
    if (!round) return;

    this.#stopTick(match);
    round.activeWindow = false;

    if (winnerId) {
      match.scores[winnerId] = (match.scores[winnerId] || 0) + 1;
    }

    this.io.to(match.roomId).emit("roundEnd", {
      winner: winnerId,
      revealedWord: round.word,
      scores: match.scores,
    });

    try {
      await this.roundRepository.createRoundSnapshot({
        roomId: match.roomId,
        roundNumber: round.roundNumber,
        word: round.word,
        winnerId,
        scores: match.scores,
        revealedTiles: round.revealedTiles,
      });
    } catch (error) {
      logger.warn("Round persistence failed. Proceeding in-memory.", error.message);
    }

    const hasWinner = Object.values(match.scores).some(
      (score) => score >= this.config.roundsToWin
    );
    if (hasWinner) {
      const leader = Object.entries(match.scores).find(([, score]) => score >= this.config.roundsToWin);
      match.status = "completed";
      this.io.to(match.roomId).emit("matchEnd", {
        winner: leader ? leader[0] : null,
        finalScores: match.scores,
      });
      return;
    }

    setTimeout(() => this.#startRound(match), this.config.interRoundDelayMs);
  }
}

module.exports = { GameService };
