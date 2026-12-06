import { HttpErrorResponse, HttpInterceptorFn } from '@angular/common/http';
import { inject } from '@angular/core';
import { catchError, throwError } from 'rxjs';
import { AuthService } from '../services/auth.service';
import { ToastService } from '../services/toast.service';

export const errorInterceptor: HttpInterceptorFn = (req, next) => {
  const auth = inject(AuthService);
  const toast = inject(ToastService);

  return next(req).pipe(
    catchError((err: HttpErrorResponse) => {
      if (err.status === 401 && !req.url.includes('/auth/login')) {
        toast.error('Sua sessão expirou. Faça login novamente.');
        auth.logout(true);
      } else if (err.status === 0) {
        toast.error('Não foi possível conectar ao servidor backend (http://localhost:8080).');
      } else if (err.status === 403) {
        const msg = err.error?.message || 'Você não tem permissão para realizar esta operação.';
        toast.error(msg);
      }
      return throwError(() => err);
    })
  );
};
