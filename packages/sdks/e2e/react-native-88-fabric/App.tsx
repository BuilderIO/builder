import {
  Content,
  _processContentResult,
  fetchOneEntry,
} from '@builder.io/sdk-react-native';
import { getProps } from '@sdk/tests';
import * as React from 'react';
import { useEffect, useState } from 'react';
import {
  Linking,
  Pressable,
  ScrollView,
  StatusBar,
  Text,
  View,
} from 'react-native';

/**
 * Minimal native-only harness for the React Native SDK on the New Architecture (RN 0.82+ is Fabric-only).
 *
 * Open a mock page with a deep link: `rn88fabric://<pathname>`, e.g. `rn88fabric://columns`,
 * or tap one of the buttons at the top.
 */

const PATHS = [
  '/',
  '/columns',
  '/text-block',
  '/image',
  '/symbols',
  '/data-bindings',
  '/state-binding',
  '/reactive-state',
  '/js-code',
  '/show-hide-if',
  '/accordion',
  '/tabs',
  '/ab-test',
  '/react-native-strict-style-mode',
  '/clickable-symbol',
];

const textBlock = (
  id: string,
  text: string,
  bindings?: Record<string, string>
) => ({
  '@type': '@builder.io/sdk:Element',
  id,
  ...(bindings ? { bindings } : {}),
  component: { name: 'Text', options: { text } },
});

/**
 * Harness-only page (not in `@sdk/tests`): a Symbol with a click action. Symbols are `noWrap` blocks, so the tap goes
 * to the Symbol's own root instead of a block wrapper.
 */
const CLICKABLE_SYMBOL_CONTENT = {
  id: 'clickable-symbol',
  data: {
    state: { taps: 0 },
    blocks: [
      {
        '@type': '@builder.io/sdk:Element',
        id: 'builder-clickable-symbol',
        actions: { click: 'state.taps = state.taps + 1' },
        component: {
          name: 'Symbol',
          options: {
            symbol: {
              data: {},
              model: 'symbol',
              content: {
                id: 'clickable-symbol-content',
                data: {
                  blocks: [textBlock('builder-symbol-text', 'Tap this Symbol')],
                },
              },
            },
          },
        },
      },
      textBlock('builder-symbol-taps', '', {
        'component.options.text': 'state.taps + " taps on the Symbol"',
      }),
    ],
  },
};

const LOCAL_PAGES: Record<string, any> = {
  '/clickable-symbol': CLICKABLE_SYMBOL_CONTENT,
};

const archInfo = () => {
  const g = globalThis as any;
  return [
    `fabric=${g.nativeFabricUIManager != null}`,
    `bridgeless=${g.RN$Bridgeless === true}`,
    `hermes=${g.HermesInternal != null}`,
  ].join(' ');
};

const pathFromUrl = (url: string | null | undefined): string | undefined => {
  if (!url) return undefined;
  const match = url.match(/^[a-z0-9+.-]+:\/\/(.*)$/i);
  if (!match) return undefined;
  return '/' + match[1].replace(/^\/+/, '').replace(/[?#].*$/, '');
};

/**
 * React Native's `Text` ignores `href` on iOS and Android, so link blocks (e.g. a Button with a `link`) only respond to
 * taps when the app passes a `linkComponent`. This one opens other mock pages in the harness and full URLs with
 * `Linking`. The SDK spreads the block's attributes (`href`, `target`, `role`, `style`, …) onto it.
 */
const makeLinkComponent = (navigate: (path: string) => void) =>
  function HarnessLink({
    href,
    target: _target,
    ...rest
  }: { href?: string; target?: string } & React.ComponentProps<typeof Text>) {
    const onPress = () => {
      if (!href) return;
      if (href.startsWith('/')) {
        navigate(href.replace(/[?#].*$/, ''));
      } else {
        Linking.openURL(href).catch((e) => console.warn(e));
      }
    };
    return <Text {...rest} onPress={onPress} />;
  };

export default function App() {
  const [pathname, setPathname] = useState<string>('/');
  const [LinkComponent] = useState(() => makeLinkComponent(setPathname));
  // `props` are stored with the path they were loaded for, so `<Content>` is only ever mounted with the
  // content of its own path. The SDK reads `data.state` and runs `jsCode` on mount only, so mounting it
  // with a previous page's content and swapping the `content` prop afterwards leaves stale root state.
  const [loaded, setLoaded] = useState<
    { path: string; props: any } | undefined
  >(undefined);
  const [error, setError] = useState<string | undefined>(undefined);

  useEffect(() => {
    Linking.getInitialURL().then((url) => {
      const p = pathFromUrl(url);
      if (p) setPathname(p);
    });
    const sub = Linking.addEventListener('url', ({ url }) => {
      const p = pathFromUrl(url);
      if (p) setPathname(p);
    });
    return () => sub.remove();
  }, []);

  useEffect(() => {
    setError(undefined);
    const localContent = LOCAL_PAGES[pathname];
    getProps({
      pathname: localContent ? '/' : pathname,
      _processContentResult,
      fetchOneEntry,
    })
      .then((props) =>
        setLoaded({
          path: pathname,
          props: localContent ? { ...props, content: localContent } : props,
        })
      )
      .catch((e) => setError(String(e?.stack || e)));
  }, [pathname]);

  const props = loaded?.path === pathname ? loaded.props : undefined;

  return (
    <View style={{ flex: 1, paddingTop: 60, backgroundColor: 'white' }}>
      <StatusBar barStyle="dark-content" />
      <Text testID="arch-info" style={{ fontSize: 11, paddingHorizontal: 8 }}>
        {archInfo()} path={pathname}
      </Text>
      <ScrollView
        horizontal
        style={{ flexGrow: 0, borderBottomWidth: 1, borderColor: '#ddd' }}
      >
        {PATHS.map((p) => (
          <Pressable
            key={p}
            onPress={() => setPathname(p)}
            style={{
              padding: 8,
              backgroundColor: p === pathname ? '#def' : undefined,
            }}
          >
            <Text style={{ fontSize: 12 }}>{p}</Text>
          </Pressable>
        ))}
      </ScrollView>
      <ScrollView style={{ flex: 1 }}>
        {error ? (
          <Text style={{ color: 'red' }}>{error}</Text>
        ) : props ? (
          <View style={{ display: 'flex', flexDirection: 'column' }}>
            <Content
              key={loaded!.path}
              {...props}
              linkComponent={LinkComponent}
            />
          </View>
        ) : (
          <Text>Loading…</Text>
        )}
      </ScrollView>
    </View>
  );
}
