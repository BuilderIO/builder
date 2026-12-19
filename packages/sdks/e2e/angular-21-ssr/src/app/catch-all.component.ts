import { Component, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import {
  Content,
  registerAction,
  type RegisteredComponent,
} from '@builder.io/sdk-angular';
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

@Component({
  selector: 'catch-all-route',
  standalone: true,
  template: `
    @if (content) {
      @if (defer === 'viewport') {
        @defer (hydrate on viewport) {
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
        }
      } @else if (defer === 'interaction') {
        @defer (hydrate on interaction; hydrate on hover) {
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
        }
      } @else {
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
      }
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

  private route = inject(ActivatedRoute);

  // `?defer=viewport|interaction` wraps the content in an incremental-hydration `@defer` block (perf measurements).
  defer: string | undefined = this.route.snapshot.queryParams['defer'];

  // Content is fetched by builderPropsResolver before this component is created, so the
  // first client render already has it and matches the server markup.
  ngOnInit() {
    const builderProps = this.route.snapshot.data['builderProps'];

    if (!builderProps) {
      return;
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
