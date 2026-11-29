import { Component, inject } from '@angular/core';
import { DashboardComponent } from './components/dashboard/dashboard';
import { LoginModalComponent } from './components/login-modal/login-modal';
import { AuthService } from './services/auth';

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [DashboardComponent, LoginModalComponent],
  template: `
    @if (auth.authenticated()) {
      <app-dashboard />
    } @else {
      <app-login-modal />
    }
  `,
})
export class App {
  auth = inject(AuthService);

  constructor() {
    this.auth.checkSession();
  }
}
