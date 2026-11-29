import { Component, signal, inject } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { AuthService } from '../../services/auth';

@Component({
  selector: 'app-login-modal',
  standalone: true,
  imports: [FormsModule],
  templateUrl: './login-modal.html',
  styleUrl: './login-modal.scss',
})
export class LoginModalComponent {
  private auth = inject(AuthService);

  username = '';
  password = '';
  loading = signal(false);
  errorMsg = signal<string | null>(null);

  async submit(): Promise<void> {
    if (this.loading()) return;
    if (!this.username.trim() || !this.password) {
      this.errorMsg.set('Ingresa tu usuario y contraseña.');
      return;
    }

    this.loading.set(true);
    this.errorMsg.set(null);

    const result = await this.auth.login(this.username, this.password);
    this.loading.set(false);

    if (!result.ok) {
      this.errorMsg.set(result.error || 'Credenciales inválidas.');
      this.password = '';
    }
  }
}
