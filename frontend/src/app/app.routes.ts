import { Routes } from '@angular/router';

export const routes: Routes = [
  {
    path: '',
    loadComponent: () =>
      import('./controller/game-duel/game-duel.component').then((m) => m.GameDuelComponent),
  },
  {
    path: '**',
    redirectTo: '',
  },
];
