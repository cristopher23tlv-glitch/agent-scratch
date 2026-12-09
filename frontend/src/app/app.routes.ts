import { Routes } from '@angular/router';
import { HomePage } from './features/home/home';

export const routes: Routes = [
  {
    path: 'chat',
    loadComponent: () => import('./features/chat/chat').then((module) => module.ChatPage),
  },
  { path: '', component: HomePage, pathMatch: 'full' },
  { path: '**', redirectTo: '' },
];
