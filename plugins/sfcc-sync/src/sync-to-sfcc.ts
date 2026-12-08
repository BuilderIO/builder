import appState from '@builder.io/app-context';
import pkg from '../package.json';

// POST syncs the model and adds its webhook; DELETE removes the webhook.
export const syncToSFCC = (modelId: string, method: 'POST' | 'DELETE' = 'POST') => {
  const pluginSettings = appState.user.organization.value.settings.plugins?.get(pkg.name);
  const forceQA = pluginSettings.get('forceUseQaApi') === true;

  return fetch(
    `${
      forceQA ? 'https://qa.builder.io' : appState.config.apiRoot()
    }/api/v1/sfcc-sync?modelId=${modelId}&apiKey=${appState.user.organization.value.id}`,
    {
      method,
      headers: {
        ...appState.user.authHeaders,
      },
    }
  ).then(async res => {
    const json = await res.json();
    if (res.status !== 200) {
      throw json;
    }
    return json;
  });
};
