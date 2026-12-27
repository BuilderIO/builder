/**
 * Quickstart snippet
 * snippets/solidjs/src/App.tsx
 */
import {
  Content,
  fetchOneEntry,
  isPreviewing,
  type BuilderContent,
} from '@builder.io/sdk-solid';
import type { RouteSectionProps } from '@solidjs/router';
import { Errored, Loading, Show, createMemo } from 'solid-js';

const BUILDER_API_KEY = 'ee9f13b4981e489a9a1209887695ef2b';

function App(props: RouteSectionProps) {
  const content = createMemo<BuilderContent | null>(async () =>
    fetchOneEntry({
      model: 'page',
      apiKey: BUILDER_API_KEY,
      userAttributes: {
        urlPath: props.location.pathname,
      },
    })
  );

  return (
    <Errored fallback={<div>Not found</div>}>
      <Loading>
        <Show
          when={content() || isPreviewing()}
          keyed
          fallback={<div>Not found</div>}
        >
          <Content content={content()} apiKey={BUILDER_API_KEY} model="page" />
        </Show>
      </Loading>
    </Errored>
  );
}

export default App;
