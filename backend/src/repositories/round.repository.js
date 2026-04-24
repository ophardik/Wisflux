const fs = require("fs/promises");
const path = require("path");
const { RoundModel } = require("../models/round.model");

class RoundRepository {
  constructor(isDbConnectedProvider, options = {}) {
    this.isDbConnectedProvider = isDbConnectedProvider;
    this.fallbackFilePath =
      options.fallbackFilePath ||
      path.resolve(__dirname, "../../data/round-snapshots.json");
  }

  async createRoundSnapshot(payload) {
    if (this.isDbConnectedProvider()) {
      await RoundModel.create(payload);
      return;
    }

    await this.#appendSnapshotToFile(payload);
  }

  async #appendSnapshotToFile(payload) {
    const normalizedPayload = {
      ...payload,
      scores: Object.fromEntries(Object.entries(payload.scores || {})),
      createdAt: new Date().toISOString(),
    };

    await fs.mkdir(path.dirname(this.fallbackFilePath), { recursive: true });
    const existingSnapshots = await this.#readSnapshotsFromFile();
    existingSnapshots.push(normalizedPayload);
    await fs.writeFile(
      this.fallbackFilePath,
      JSON.stringify(existingSnapshots, null, 2),
      "utf-8"
    );
  }

  async #readSnapshotsFromFile() {
    try {
      const raw = await fs.readFile(this.fallbackFilePath, "utf-8");
      const parsed = JSON.parse(raw);
      return Array.isArray(parsed) ? parsed : [];
    } catch (error) {
      if (error.code === "ENOENT") {
        return [];
      }
      throw error;
    }
  }
}

module.exports = { RoundRepository };
