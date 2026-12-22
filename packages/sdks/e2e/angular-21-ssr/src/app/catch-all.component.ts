import { Component, inject } from '@angular/core';
import { ActivatedRoute, type ResolveFn } from '@angular/router';
// fails because type imports cannot be injected
// eslint-disable-next-line @typescript-eslint/consistent-type-imports
import { HttpClient, HttpResponse } from '@angular/common/http';
import {
  Content,
  _processContentResult,
  fetchOneEntry,
  registerAction,
  type RegisteredComponent,
} from '@builder.io/sdk-angular';
import { getProps } from '@sdk/tests';
import { firstValueFrom } from 'rxjs';
import { customComponents } from './custom-components';

interface BuilderProps {
  apiVersion: string;
  canTrack?: boolean;
  trustedHosts?: undefined;
  apiKey: string;
  model: string;
  content: any;
  data?: any;
  apiHost?: string;
  locale?: string;
}

// Resolved before the route renders: Angular only hydrates the server DOM if the content is there on the first render.
export const builderPropsResolver: ResolveFn<BuilderProps | null> = async (
  route,
  state
) => {
  const http = inject(HttpClient);
  const urlPath = state.url.split('?')[0] || '';

  const queryParams = route.queryParams;
  const searchParams = new URLSearchParams();
  Object.entries(queryParams).forEach(([key, value]) => {
    searchParams.append(key, value as string);
  });

  // Example usage of HttpClient and overriding fetch in fetchOneEntry
  const _httpClientFetch = async (url: string, options: RequestInit) => {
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

  const builderProps = await getProps({
    pathname: urlPath,
    _processContentResult,
    fetchOneEntry: (args) => {
      return fetchOneEntry({
        ...args,
        fetch: _httpClientFetch,
      });
    },
  });

  if (!builderProps) {
    return null;
  }

  if (typeof window !== 'undefined') {
    registerAction({
      name: 'test-action',
      kind: 'function',
      id: 'test-action-id',
      inputs: [
        {
          name: 'actionName',
          type: 'string',
          required: true,
          helperText: 'Action name',
        },
      ],
      action: () => {
        return `console.log("function call") `;
      },
    });
  }

  return builderProps as BuilderProps;
};

@Component({
  selector: 'catch-all-route',
  standalone: true,
  template: `
    @if (content) {
      <builder-content
        [model]="model"
        [content]="content"
        [apiKey]="apiKey"
        [customComponents]="customComponents"
        [data]="data"
        [apiHost]="apiHost"
        [locale]="locale"
        [trustedHosts]="trustedHosts"
        [canTrack]="canTrack"
      ></builder-content>
    } @else {
      <div>404 - Content not found</div>
    }
  `,
  imports: [Content],
})
export class CatchAllComponent {
  canTrack: BuilderProps['canTrack'];
  trustedHosts: BuilderProps['trustedHosts'];
  apiKey: BuilderProps['apiKey'] = 'abcd';
  model: BuilderProps['model'] = 'page';
  content: BuilderProps['content'];
  data: BuilderProps['data'];
  apiHost: BuilderProps['apiHost'];
  locale: BuilderProps['locale'];
  customComponents: RegisteredComponent[] = customComponents;

  constructor() {
    const builderProps = inject(ActivatedRoute).snapshot.data[
      'builderProps'
    ] as BuilderProps | null;
    if (!builderProps) {
      return;
    }
    this.content = builderProps.content;
    this.canTrack = builderProps.canTrack;
    this.trustedHosts = builderProps.trustedHosts;
    this.apiKey = builderProps.apiKey;
    this.model = builderProps.model;
    this.data = builderProps.data;
    this.apiHost = builderProps.apiHost;
    this.locale = builderProps.locale;
  }
}
