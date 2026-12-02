import {
  Content,
  _processContentResult,
  fetchOneEntry,
} from '@builder.io/sdk-react-native';
import { getProps } from '@sdk/tests';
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
 * Open a mock page with a deep link: `rn83fabric://<pathname>`, e.g. `rn83fabric://columns`,
 * or tap one of the buttons at the top.
 */

const PATHS = [
  '/',
  '/columns',
  '/text-block',
  '/image',
  '/symbols',
  '/data-bindings',
  '/reactive-state',
  '/show-hide-if',
  '/accordion',
  '/tabs',
  '/ab-test',
  '/react-native-strict-style-mode',
];

const archInfo = () => {
  const g = globalThis as any;
  return [
    `fabric=${g.nativeFabricUIManager != null}`,
    `bridgeless=${g.RN$Bridgeless === true}`,
    `hermes=${g.HermesInternal != null}`,
  ].join(' ');
};

const pathFromUrl = (url: string | null): string | undefined => {
  if (!url) return undefined;
  const match = url.match(/^[a-z0-9+.-]+:\/\/(.*)$/i);
  if (!match) return undefined;
  return '/' + match[1].replace(/^\/+/, '').replace(/[?#].*$/, '');
};

export default function App() {
  const [pathname, setPathname] = useState<string>('/');
  const [props, setProps] = useState<any>(undefined);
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
    setProps(undefined);
    setError(undefined);
    getProps({ pathname, _processContentResult, fetchOneEntry })
      .then((resp) => setProps(resp))
      .catch((e) => setError(String(e?.stack || e)));
  }, [pathname]);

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
            <Content key={pathname} {...props} />
          </View>
        ) : (
          <Text>Loading…</Text>
        )}
      </ScrollView>
    </View>
  );
}
