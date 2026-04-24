import { Component, Input } from '@angular/core';

@Component({
  selector: 'app-game-header',
  standalone: true,
  template: `
    <header class="header">
      <h1>{{ title }}</h1>
      <p>{{ subtitle }}</p>
    </header>
  `,
  styles: [
    `
      .header {
        margin-bottom: 16px;
      }
      h1 {
        margin: 0;
        font-size: 28px;
      }
      p {
        margin: 6px 0 0;
        color: #94a3b8;
      }
    `,
  ],
})
export class GameHeaderComponent {
  @Input() title = 'Hidden Word Duel';
  @Input() subtitle = 'Real-time multiplayer word guessing game';
}
