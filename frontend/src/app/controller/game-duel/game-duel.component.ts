import { ChangeDetectorRef, Component, OnDestroy } from '@angular/core';
import { FormsModule } from '@angular/forms';
import {
  GuessAcceptedEvent,
  GuessRejectedEvent,
  LobbyPlayer,
  LobbyUpdateEvent,
  MatchEndEvent,
  RevealTileEvent,
  RoundEndEvent,
  StartRoundEvent,
  TickStartEvent,
} from '../../model/game.types';
import { SocketGameService } from '../../util/service/socket-game.service';
import { GameHeaderComponent } from '../../shared/components/game-header.component';
import { ScoreboardComponent } from '../../shared/components/scoreboard.component';

@Component({
  selector: 'app-game-duel',
  standalone: true,
  imports: [FormsModule, GameHeaderComponent, ScoreboardComponent],
  templateUrl: './game-duel.component.html',
  styleUrl: './game-duel.component.css',
})
export class GameDuelComponent implements OnDestroy {
  username = '';
  hasJoined = false;
  roomId = '';
  myPlayerId = '';

  lobbyPlayers: LobbyPlayer[] = [];
  scores: Record<string, number> = {};

  roundId = '';
  roundNumber = 0;
  tickNumber = 0;
  tickSeconds = 0;
  maskedWord: string[] = [];
  guess = '';
  canSubmitGuess = false;
  guessUsedThisTick = false;

  roundBanner: { kind: 'info' | 'success' | 'warning'; text: string } | null = null;

  matchWinner: string | null = null;
  eventLog: string[] = [];

  constructor(
    private readonly socketGameService: SocketGameService,
    private readonly cdr: ChangeDetectorRef
  ) {
    this.bindSocketEvents();
  }

  private refresh(): void {
    this.cdr.detectChanges();
  }

  ngOnDestroy(): void {
    this.socketGameService.disconnect();
  }

  joinLobby(): void {
    if (!this.username.trim()) return;
    this.hasJoined = true;
    this.socketGameService.client.emit('joinLobby', { username: this.username.trim() });
    this.refresh();
  }

  submitGuess(): void {
    if (!this.canSubmitGuess || this.guessUsedThisTick || !this.guess.trim()) {
      return;
    }
    const guessText = this.guess.trim();
    this.guessUsedThisTick = true;
    this.guess = '';
    this.refresh();
    this.socketGameService.client.emit('submitGuess', {
      roundId: this.roundId,
      guessText,
    });
  }

  getPlayerName(playerId: string | null): string {
    if (!playerId) return 'Draw';
    const player = this.lobbyPlayers.find((item) => item.playerId === playerId);
    return player?.username ?? playerId.slice(0, 6);
  }

  private bindSocketEvents(): void {
    const socket = this.socketGameService.client;

    socket.on('connect', () => {
      this.myPlayerId = socket.id || '';
      this.pushLog('Connected to game server.');
      // Rejoin lobby after socket reconnect/server restart so queued players stay matchable.
      if (this.hasJoined && this.username.trim()) {
        this.socketGameService.client.emit('joinLobby', { username: this.username.trim() });
        this.pushLog('Rejoined lobby after reconnect.');
      }
      this.refresh();
    });

    socket.on('lobbyUpdate', (payload: LobbyUpdateEvent) => {
      this.roomId = payload.roomId;
      this.lobbyPlayers = payload.players;
      this.pushLog(`Lobby update: ${payload.players.length}/2 players.`);
      this.refresh();
    });

    socket.on('startRound', (payload: StartRoundEvent) => {
      this.roundId = payload.roundId;
      this.roundNumber = payload.roundNumber;
      this.scores = payload.scores || {};
      this.matchWinner = null;
      this.guessUsedThisTick = false;
      this.guess = '';
      this.maskedWord = Array.from({ length: payload.wordLength }, () => '_');
      this.roundBanner = {
        kind: 'info',
        text: `Round ${payload.roundNumber} — new word (${payload.wordLength} letters).`,
      };
      this.pushLog(`Round ${payload.roundNumber} started (new word).`);
      this.refresh();
    });

    socket.on('tickStart', (payload: TickStartEvent) => {
      this.tickNumber = payload.tickNumber;
      this.tickSeconds = payload.tickSeconds;
      this.maskedWord = payload.maskedWord;
      this.guessUsedThisTick = false;
      this.canSubmitGuess = true;
      this.pushLog(`Tick ${payload.tickNumber} — one guess per player this tick.`);
      this.refresh();
    });

    socket.on('tickEnd', () => {
      this.canSubmitGuess = false;
      this.refresh();
    });

    socket.on('revealTile', (payload: RevealTileEvent) => {
      this.maskedWord = payload.maskedWord;
      this.pushLog(`Tile revealed at position ${payload.index + 1}.`);
      this.refresh();
    });

    socket.on('roundEnd', (payload: RoundEndEvent) => {
      this.canSubmitGuess = false;
      this.guessUsedThisTick = true;
      this.scores = payload.scores || {};
      if (payload.winner === this.myPlayerId) {
        this.roundBanner = {
          kind: 'success',
          text: `You won this round! The word was "${payload.revealedWord}". The next round will use a new word after a short pause.`,
        };
      } else if (payload.winner) {
        this.roundBanner = {
          kind: 'warning',
          text: `${this.getPlayerName(payload.winner)} won this round! The word was "${payload.revealedWord}".`,
        };
      } else {
        this.roundBanner = {
          kind: 'info',
          text: `Round over — the word was "${payload.revealedWord}" (no one guessed it in time). Next round: new word.`,
        };
      }
      const result = payload.winner ? this.getPlayerName(payload.winner) : 'Draw';
      this.pushLog(`Round end: ${result}. Word was "${payload.revealedWord}".`);
      this.refresh();
    });

    socket.on('matchEnd', (payload: MatchEndEvent) => {
      this.matchWinner = payload.winner;
      this.scores = payload.finalScores || {};
      this.roundBanner = {
        kind: 'success',
        text: `Match over! ${payload.winner ? `Winner: ${this.getPlayerName(payload.winner)}` : 'It\'s a draw.'}`,
      };
      const result = payload.winner ? this.getPlayerName(payload.winner) : 'Draw';
      this.pushLog(`Match completed. Winner: ${result}.`);
      this.refresh();
    });

    socket.on('guessAccepted', (payload: GuessAcceptedEvent) => {
      if (payload.isCorrect) {
        const who =
          payload.playerId === this.myPlayerId ? 'You' : this.getPlayerName(payload.playerId);
        this.roundBanner = {
          kind: 'success',
          text: `${who} guessed the word: "${payload.revealedWord ?? ''}"!`,
        };
        this.pushLog(`Correct: ${who} found the word.`);
        this.guessUsedThisTick = true;
        this.canSubmitGuess = false;
      } else if (payload.playerId === this.myPlayerId) {
        this.pushLog('That guess was wrong. Wait for the next tick for another try.');
        this.guessUsedThisTick = true;
        this.roundBanner = {
          kind: 'warning',
          text: 'Your guess was wrong. You can try again on the next tick (one guess per tick).',
        };
      } else {
        this.pushLog(`${this.getPlayerName(payload.playerId)} guessed (incorrect).`);
      }
      this.refresh();
    });

    socket.on('guessRejected', (payload: GuessRejectedEvent) => {
      this.pushLog(`Guess rejected: ${payload.reason}`);
      if (payload.reason === 'Invalid round id.') {
        this.guessUsedThisTick = false;
      }
      this.refresh();
    });

    socket.on('playerDisconnected', ({ playerId }: { playerId: string }) => {
      this.pushLog(`Player disconnected: ${this.getPlayerName(playerId)}.`);
      this.refresh();
    });

    socket.on('connect_error', (err: Error) => {
      this.pushLog(`Connection error: ${err.message || 'check backend on port 4000'}`);
      this.refresh();
    });
  }

  private pushLog(message: string): void {
    const stamp = new Date().toLocaleTimeString();
    this.eventLog = [`[${stamp}] ${message}`, ...this.eventLog].slice(0, 12);
  }
}
