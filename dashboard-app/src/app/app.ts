import { Component, OnInit, inject } from '@angular/core';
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
    } @else if (!auth.checking()) {
      <app-login-modal />
    }
  `,
})
export class App implements OnInit {
  auth = inject(AuthService);

  ngOnInit(): void {
    this.auth.checkSession();
  }
}
