import { pluginId } from './constants';
import appState from '@builder.io/app-context';
import { saveModelWebhooks } from './save-model-webhooks';

export const createWebhook = async (model: any) => {
  const pluginSettings = appState.user.organization.value.settings.plugins.get(pluginId);
  const algoliaAppId = pluginSettings.get('algoliaAppId');
  // Builder adds this key when it fires the webhook; it only has to exist.
  const pluginPrivateKey = await appState.globalState.getPluginPrivateKey(pluginId);

  if (!pluginPrivateKey) {
    return;
  }

  const newWebhook = {
    meta: {
      pluginId,
    },
    customHeaders: [],
    url: `${appState.config.apiRoot()}/api/v1/algolia-sync/webhook?algoliaAppId=${algoliaAppId}&modelId=${
      model.id
    }&apiKey=${appState.user.apiKey}`,
  };

  // Replace an existing Algolia webhook on this model. Its saved URL is masked except for the path.
  const webhooks = JSON.parse(JSON.stringify(model.webhooks || []));
  const newHookPath = newWebhook.url.split('?')[0];
  const existingIndex = webhooks.findIndex(
    (webhook: any) => webhook.url?.split('?')[0] === newHookPath
  );
  if (existingIndex >= 0) {
    webhooks[existingIndex] = newWebhook;
  } else {
    webhooks.push(newWebhook);
  }

  await saveModelWebhooks(model.id, webhooks);
  appState.snackBar.show('Algolia webhook saved');
};
