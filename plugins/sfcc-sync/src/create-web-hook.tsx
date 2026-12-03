import appState from '@builder.io/app-context';
import pkg from '../package.json';
import { saveModelWebhooks } from './save-model-webhooks';

export const createWebhook = async (model: any) => {
  // Builder adds this key when it fires the webhook; it only has to exist.
  await appState.globalState.getPluginPrivateKey(pkg.name);

  const pluginSettings = appState.user.organization.value.settings.plugins?.get(pkg.name);
  const forceQA = pluginSettings.get('forceUseQaApi') === true;

  const newWebhook = {
    customHeaders: [],
    url: `${
      forceQA ? 'https://qa.builder.io' : appState.config.apiRoot()
    }/api/v1/sfcc-sync/webhook?modelId=${model.id}&apiKey=${appState.user.apiKey}`,
  };

  const webhooks = JSON.parse(JSON.stringify(model.webhooks || []));
  await saveModelWebhooks(model.id, [...webhooks, newWebhook]);
  model.webhooks = [...webhooks, newWebhook];
  appState.snackBar.show('SFCC webhook saved');
};
