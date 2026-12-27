import { _processContentResult, Content } from '@builder.io/sdk-solid';
import { getProps } from '@sdk/tests';
import type { Component } from 'solid-js';
import { createMemo, Errored, Loading, Show } from 'solid-js';
import BuilderBlockWithClassName from './components/BuilderBlockWithClassName';

const builderBlockWithClassNameCustomComponent = {
  name: 'BuilderBlockWithClassName',
  component: BuilderBlockWithClassName,
  shouldReceiveBuilderProps: {
    builderBlock: true,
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

const App: Component = () => {
  const props = createMemo(async () => getProps({ _processContentResult }));

  return (
    <Errored fallback={<div>Content Not Found</div>}>
      <Loading fallback={<div>Content Not Found</div>}>
        <Show when={props()} fallback={<div>Content Not Found</div>}>
          {(resolved) => (
            <Content
              {...resolved()}
              customComponents={[builderBlockWithClassNameCustomComponent]}
            />
          )}
        </Show>
      </Loading>
    </Errored>
  );
};

export default App;
