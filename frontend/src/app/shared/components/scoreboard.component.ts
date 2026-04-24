import { Component, Input } from '@angular/core';
import { LobbyPlayer } from '../../model/game.types';

@Component({
  selector: 'app-scoreboard',
  standalone: true,
  template: `
    <section class="panel">
      <h2>Scoreboard</h2>
      <ul>
        @for (player of players; track player.playerId) {
          <li>{{ player.username }}: {{ scores[player.playerId] || 0 }}</li>
        }
      </ul>
    </section>
  `,
  styles: [
    `
      .panel {
        background: #1e293b;
        border: 1px solid #334155;
        border-radius: 10px;
        padding: 16px;
      }
      h2 {
        margin: 0 0 12px;
      }
      ul {
        margin: 0;
        padding: 0;
        list-style: none;
      }
      li {
        padding: 4px 0;
      }
    `,
  ],
})
export class ScoreboardComponent {
  @Input() players: LobbyPlayer[] = [];
  @Input() scores: Record<string, number> = {};
}
