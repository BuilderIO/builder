import {
  provideZoneChangeDetection,
  type ApplicationConfig,
} from '@angular/core';
import { provideRouter } from '@angular/router';

import { provideHttpClient, withFetch } from '@angular/common/http';
import {
  provideClientHydration,
  withEventReplay,
  withIncrementalHydration,
} from '@angular/platform-browser';
import { provideBuilderHydration } from '@builder.io/sdk-angular';
import { routes } from './app.routes';

// Set by `define` in angular.json. `ng build --configuration=production,hydration` turns it on.
declare const BUILDER_HYDRATION: boolean;

export const appConfig: ApplicationConfig = {
  providers: [
    provideZoneChangeDetection({ eventCoalescing: true }),
    provideRouter(routes),
    provideClientHydration(withEventReplay(), withIncrementalHydration()),
    provideHttpClient(withFetch()),
    ...(BUILDER_HYDRATION ? [provideBuilderHydration()] : []),
  ],
};
