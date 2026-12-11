import { ApplicationConfig, provideZoneChangeDetection } from '@angular/core';
import { provideRouter } from '@angular/router';
import { provideAnimations } from '@angular/platform-browser/animations';

import { routes } from './app.routes';
import { provideClientHydration } from '@angular/platform-browser';
import { provideHttpClient, withInterceptors, withFetch } from '@angular/common/http';
import { authInterceptor } from './core/interceptors/auth.interceptor';
import { retryInterceptor } from './core/interceptors/retry.interceptor';
import { errorInterceptor } from './core/interceptors/error.interceptor';

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }), 
    provideRouter(routes), 
    provideClientHydration(),
    provideAnimations(), 
    provideHttpClient(
      withFetch(),
      // Order matters: the first interceptor is the outermost. Errors travel
      // back in reverse order, so the retry interceptor sees them first, then
      // the auth interceptor (which can refresh the token on 401), and only
      // errors that are still unresolved reach the error interceptor.
      withInterceptors([
        errorInterceptor,
        authInterceptor,
        retryInterceptor
      ])
    )
  ]
};
