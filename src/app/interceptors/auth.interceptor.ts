import { HttpInterceptorFn, HttpErrorResponse } from '@angular/common/http';
import { inject } from '@angular/core';
import { Router } from '@angular/router';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../domain/services/auth/auth.service';
import { ProcesoStateService } from '../domain/services/proceso/proceso-state.service';

export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const authService = inject(AuthService);
  const router = inject(Router);
  const token = authService.getToken();

  if (token) {
    req = req.clone({
      setHeaders: { Authorization: `Bearer ${token}` }
    });
  }

  return next(req).pipe(
    catchError((error: HttpErrorResponse) => {
      // No cerrar sesión cuando se intenta iniciar sesión
      const isLoginRequest = req.url.includes('/auth/signin');

      if (error.status === 401 && !isLoginRequest) {
        authService.logout();
      }

      // Siempre propagar el error al componente
      return throwError(() => error);
    })
  );
};