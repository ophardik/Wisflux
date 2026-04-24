function registerGameSocket(io, gameService) {
  io.on("connection", (socket) => {
    socket.on("joinLobby", ({ username }) => {
      gameService.handleJoinLobby(socket, username);
    });

    socket.on("submitGuess", async (payload) => {
      await gameService.handleSubmitGuess(socket, payload);
    });

    socket.on("disconnect", async () => {
      await gameService.handleDisconnect(socket);
    });
  });
}

module.exports = { registerGameSocket };
