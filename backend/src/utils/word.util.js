function pickRandomWord(words) {
  return words[Math.floor(Math.random() * words.length)];
}

function buildMaskedWord(word, revealedTiles) {
  return word.split("").map((ch, idx) => (revealedTiles[idx] ? ch : "_"));
}

function getHiddenIndexes(revealedTiles) {
  return revealedTiles.map((revealed, idx) => (!revealed ? idx : -1)).filter((idx) => idx !== -1);
}

function pickRandomIndex(indexes) {
  return indexes[Math.floor(Math.random() * indexes.length)];
}

module.exports = {
  pickRandomWord,
  buildMaskedWord,
  getHiddenIndexes,
  pickRandomIndex,
};
