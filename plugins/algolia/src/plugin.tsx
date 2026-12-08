import { Builder } from '@builder.io/react';
import appState from '@builder.io/app-context';
import { pluginId } from './constants';
import { syncToAlgolia } from './sync-to-algolia';

Builder.register('plugin', {
  id: pluginId,
  name: 'Algolia',
  settings: [
    {
      name: 'algoliaKey',
      type: 'text',
      defaultValue: true,
    },
    {
      name: 'algoliaAppId',
      type: 'text',
      defaultValue: true,
    },
  ],

  ctaText: 'Save',

  async onSave(actions: OnSaveActions) {
    // update plugin setting
    await actions.updateSettings({
      hasConnected: true,
    });

    appState.dialogs.alert('Plugin settings saved.');
  },
});

interface OnSaveActions {
  updateSettings(partal: Record<string, any>): Promise<void>;
}

interface AppActions {
  triggerSettingsDialog(pluginId: string): Promise<void>;
}

Builder.register('app.onLoad', async ({ triggerSettingsDialog }: AppActions) => {
  const pluginSettings = appState.user.organization.value.settings.plugins?.get(pluginId);
  const hasConnected = pluginSettings?.get('hasConnected');
  if (!hasConnected) {
    await triggerSettingsDialog(pluginId);
  }
});

Builder.register('model.action', {
  name: 'Sync to Algolia',
  showIf() {
    return appState.user.can('admin');
  },
  async onClick(model: any) {
    if (
      !(await appState.dialogs.confirm(
        `This will sync all current and future entries in the "${model.name}" model to Algolia.`,
        'Continue'
      ))
    ) {
      return;
    }
    // Asks the user to approve the plugin's write key. The sync endpoint needs it for the webhook.
    if (!(await appState.globalState.getPluginPrivateKey(pluginId))) {
      return;
    }
    appState.globalState.showGlobalBlockingLoadingIndicator = true;
    await syncToAlgolia(model.name);
    appState.snackBar.show('Syncing to Algolia');
    appState.globalState.showGlobalBlockingLoadingIndicator = false;
  },
});
