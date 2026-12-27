/**
 * https://www.builder.io/c/docs/integrate-section-building
 * https://www.builder.io/c/blueprints/announcement-bar
 * src/components/AnnouncementBar.tsx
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
const MODEL = 'announcement-bar';

function AnnouncementBar(props: RouteSectionProps) {
  const content = createMemo<BuilderContent | null>(async () =>
    fetchOneEntry({
      model: MODEL,
      apiKey: BUILDER_API_KEY,
      userAttributes: {
        urlPath: props.location.pathname,
      },
    })
  );

  return (
    <>
      <Errored fallback={null}>
        <Loading>
          <Show when={content() || isPreviewing()} keyed>
            <Content
              content={content()}
              apiKey={BUILDER_API_KEY}
              model={MODEL}
            />
          </Show>
        </Loading>
      </Errored>

      {/* Your content coming from your app (or also Builder) */}
      <div>The rest of your page goes here</div>
    </>
  );
}

export default AnnouncementBar;
