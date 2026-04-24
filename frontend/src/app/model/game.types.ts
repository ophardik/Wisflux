export interface LobbyPlayer {
  playerId: string;
  username: string;
}

export interface LobbyUpdateEvent {
  roomId: string;
  players: LobbyPlayer[];
}

export interface StartRoundEvent {
  roundId: string;
  roundNumber: number;
  wordLength: number;
  scores: Record<string, number>;
}

export interface TickStartEvent {
  roundId: string;
  tickNumber: number;
  tickSeconds: number;
  maskedWord: string[];
  tickEndsAt: number;
}

export interface RevealTileEvent {
  roundId: string;
  index: number;
  letter: string;
  maskedWord: string[];
}

export interface RoundEndEvent {
  winner: string | null;
  revealedWord: string;
  scores: Record<string, number>;
}

export interface MatchEndEvent {
  winner: string | null;
  finalScores: Record<string, number>;
}

export interface GuessRejectedEvent {
  reason: string;
}

export interface GuessAcceptedEvent {
  playerId: string;
  isCorrect: boolean;
  tickNumber: number;
  /** Present when a player guesses the full word correctly */
  revealedWord?: string;
}
