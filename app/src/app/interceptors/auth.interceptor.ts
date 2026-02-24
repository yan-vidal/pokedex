import { HttpInterceptorFn } from '@angular/common/http';

/**
 * AUTH INTERCEPTOR
 * Directly accesses LocalStorage to retrieve the token.
 * This breaks circular dependencies between AuthService -> HttpClient -> Interceptor.
 */
export const authInterceptor: HttpInterceptorFn = (req, next) => {
  const token = localStorage.getItem('pokedex_token');

  if (token) {
    const authReq = req.clone({
      setHeaders: {
        Authorization: `Bearer ${token}`
      }
    });
    return next(authReq);
  }

  return next(req);
};
