const mongoose = require("mongoose");

const roundSchema = new mongoose.Schema(
  {
    roomId: { type: String, required: true },
    roundNumber: { type: Number, required: true },
    word: { type: String, required: true },
    winnerId: { type: String, default: null },
    scores: { type: Map, of: Number, default: {} },
    revealedTiles: { type: [Boolean], default: [] },
  },
  { timestamps: true }
);

const RoundModel = mongoose.model("Round", roundSchema);

module.exports = { RoundModel };
