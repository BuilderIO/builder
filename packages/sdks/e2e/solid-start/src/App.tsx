import { Content, _processContentResult } from '@builder.io/sdk-solid';
import { getProps } from '@sdk/tests';
import { Title } from '@solidjs/meta';
import {
  createRouter,
  defineRoutes,
  type RouteSectionProps,
} from '@solidjs/router';
import { Errored, Loading, Show, createMemo } from 'solid-js';
import BuilderBlockWithClassName from '~/components/BuilderBlockWithClassName';

const builderBlockWithClassNameCustomComponent = {
  name: 'BuilderBlockWithClassName',
  component: BuilderBlockWithClassName,
  shouldReceiveBuilderProps: {
    builderBlock: true,
    builderContext: true,
    builderComponents: true,
  },
  inputs: [
    {
      name: 'content',
      type: 'uiBlocks',
      defaultValue: [
        {
          '@type': '@builder.io/sdk:Element',
          '@version': 2,
          id: 'builder-c6e179528dee4e62b337cf3f85d6496f',
          component: {
            name: 'Text',
            options: {
              text: 'Enter some text...',
            },
          },
          responsiveStyles: {
            large: {
              display: 'flex',
              flexDirection: 'column',
              position: 'relative',
              flexShrink: '0',
              boxSizing: 'border-box',
              marginTop: '20px',
              lineHeight: 'normal',
              height: 'auto',
            },
          },
        },
      ],
    },
  ],
};

function Page(routeProps: RouteSectionProps) {
  const props = createMemo(async () =>
    getProps({
      pathname: routeProps.location.pathname,
      _processContentResult,
    })
  );

  return (
    <main>
      <Title>Hello World</Title>
      <Errored fallback={<div>Content Not Found</div>}>
        <Loading fallback={<div>Content Not Found</div>}>
          <Show when={props()} keyed fallback={<div>Content Not Found</div>}>
            {(resolved) => (
              <Content
                {...resolved}
                customComponents={[builderBlockWithClassNameCustomComponent]}
              />
            )}
          </Show>
        </Loading>
      </Errored>
    </main>
  );
}

const Router = createRouter({
  routes: defineRoutes([
    {
      path: '/*page',
      component: Page,
    },
  ]),
});

export default function App() {
  return <Router />;
}
