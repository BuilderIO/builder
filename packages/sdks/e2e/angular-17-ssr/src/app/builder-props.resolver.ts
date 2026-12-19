import { inject } from '@angular/core';
import type { ResolveFn } from '@angular/router';
import { HttpClient, type HttpResponse } from '@angular/common/http';
import {
  _processContentResult,
  fetchOneEntry,
  getBuilderSearchParams,
} from '@builder.io/sdk-angular';
import { getProps } from '@sdk/tests';
import { firstValueFrom } from 'rxjs';

// Runs before the route component is created (on the server and in the browser), so the
// Builder content is ready on the browser's first render and hydration can claim the server DOM.
export const builderPropsResolver: ResolveFn<any> = async (route, state) => {
  const http = inject(HttpClient);

  // Example usage of HttpClient and overriding fetch in fetchOneEntry
  const httpClientFetch = async (url: string, options: RequestInit) => {
    return firstValueFrom(
      http.request<any>(options.method || 'GET', url, {
        body: options.body,
        headers: options.headers as any,
        ...options,
        observe: 'response',
        responseType: 'json',
      })
    ).then((response: HttpResponse<any>) => {
      return {
        ok: response.status >= 200 && response.status < 300,
        status: response.status,
        json: () => Promise.resolve(response.body),
      };
    });
  };

  const urlPath = state.url.split('?')[0] || '';

  const searchParams = new URLSearchParams();
  Object.entries(route.queryParams).forEach(([key, value]) => {
    searchParams.append(key, value as string);
  });

  return getProps({
    pathname: urlPath,
    _processContentResult,
    options: getBuilderSearchParams(searchParams),
    fetchOneEntry: (args) => {
      return fetchOneEntry({
        ...args,
        fetch: httpClientFetch,
      });
    },
  });
};
