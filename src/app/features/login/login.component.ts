import { Component, signal } from '@angular/core';
import { CommonModule } from '@angular/common';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { Router, ActivatedRoute } from '@angular/router';
import { AuthService } from '../../domain/services/auth/auth.service';
import { finalize } from 'rxjs';

@Component({
  selector: 'app-login',
  standalone: true,
  imports: [CommonModule, ReactiveFormsModule],
  templateUrl: './login.component.html',
  styleUrl: './login.component.scss'
})
export class LoginComponent {
  loginForm: FormGroup;
  isLoading = signal(false);
  errorMessage = signal('');
  showPassword = signal(false);

  mostrarMensaje = false;

  constructor(
    private fb: FormBuilder,
    private authService: AuthService,
    private router: Router
  ) {
    this.loginForm = this.fb.group({
      email: ['', [Validators.required, Validators.email]],
      password: ['', [Validators.required, Validators.minLength(1)]]
    });
  }

  get email() { return this.loginForm.get('email'); }
  get password() { return this.loginForm.get('password'); }

  onSubmit(): void {
    if (this.isLoading()) {
      return;
    }

    if (this.loginForm.invalid) {
      this.markFormGroupTouched();
      return;
    }

    this.isLoading.set(true);
    this.errorMessage.set('');
    this.mostrarMensaje = false;

    this.authService.login(this.loginForm.value).pipe(
      finalize(() => {
        this.isLoading.set(false);
      })
    ).subscribe({
      next: (response) => {
      },
      error: (error) => {
        this.loginForm.get('password')?.reset();
        if (error.status === 401) {
          this.errorMessage.set(
            'Correo o contraseña incorrectos.'
          );
        } else if (error.status === 403) {
          this.errorMessage.set(
            'Tu cuenta se encuentra inactiva. Contacta con el administrador.'
          );
        } else if (error.status === 0) {
          this.errorMessage.set(
            'No se pudo conectar con el servidor.'
          );
        } else {
          this.errorMessage.set(
            'Ha ocurrido un error inesperado. Contacta al administrador.'
          );
        }
        this.mostrarMensaje = true;
      }
    });
  }

  togglePassword(): void {
    this.showPassword.update(v => !v);
  }

  private markFormGroupTouched(): void {
    Object.keys(this.loginForm.controls).forEach(key => {
      this.loginForm.get(key)?.markAsTouched();
    });
  }
}