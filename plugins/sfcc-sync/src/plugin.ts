import { Builder } from '@builder.io/react';
import appState from '@builder.io/app-context';
import { syncToSFCC } from './sync-to-sfcc';
import { createWebhook } from './create-web-hook';
import pkg from '../package.json';
import { getPath, onContentEditorLoad } from './on-editor-load';
import { getSFCCWebhookIndex } from './utils';
import { saveModelWebhooks } from './save-model-webhooks';

Builder.register('editor.onLoad', onContentEditorLoad);

Builder.register('plugin', {
  id: pkg.name,
  name: 'SFCC Content Sync',
  settings: [
    {
      name: 'clientId',
      type: 'text',
      defaultValue: true,
      helperText: 'SFCC OCAPI client Id',
    },
    {
      name: 'password',
      type: 'password',
      helperText: 'SFCC OCAPI password',
    },
    ,
    {
      name: 'libraryName',
      type: 'text',
      defaultValue: 'RefArchGlobal',
      helperText: 'RefArchGlobal',
    },
    {
      name: 'forceUseQaApi',
      type: 'boolean',
      helperText: `Use Builder's QA API`,
    },
    {
      name: 'previewLibraryName',
      type: 'text',
      helperText: 'Optional, only provide if different than library name',
    },
    {
      name: 'apiPath',
      type: 'text',
      helperText: 'SFCC API path, no trailing slash or sub path, just domain.com',
    },
    {
      name: 'pathPrefix',
      friendlyName: 'Preview Path Prefix',
      type: 'url',
      helperText: 'An optional URL prefix for the preview area, e.g: /us/en/',
    },
    {
      name: 'disableURLUpdates',
      friendlyName: 'Disable preview URL updates',
      type: 'boolean',
      advanced: true,
      helperText:
        'by default the preview URL will be updated to match the SFCC preview URL, disable this if you want to use your own preview URL',
    },
  ],

  ctaText: 'Connect',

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
  const pluginSettings = appState.user.organization.value.settings.plugins?.get(pkg.name);
  const hasConnected = pluginSettings?.get('hasConnected');
  if (!hasConnected) {
    await triggerSettingsDialog(pkg.name);
  }
});

Builder.register('model.action', {
  name(model: any) {
    if (getSFCCWebhookIndex(model) === -1) {
      return 'Sync to SFCC';
    }
    return 'Cancel syncing to SFCC';
  },
  showIf() {
    return appState.user.can('admin');
  },
  async onClick(model: any) {
    const webhookIndex = getSFCCWebhookIndex(model);
    const confirmation =
      webhookIndex !== -1
        ? `Remove syncing "${model.name}" entries to SFCC?`
        : `This will sync all current and future entries in the "${model.name}" model to SFCC`;
    if (!(await appState.dialogs.confirm(confirmation, 'Continue'))) {
      return;
    }
    appState.globalState.showGlobalBlockingLoadingIndicator = true;
    if (webhookIndex === -1) {
      try {
        await createWebhook(model);
        await syncToSFCC(model.id);
        const pluginSettings = appState.user.organization.value.settings.plugins?.get(pkg.name);
        const apiPath = pluginSettings.get('apiPath');
        const pathPrefix = pluginSettings.get('pathPrefix');
        // todo: library name per model ?
        const libraryName = pluginSettings.get('libraryName');
        const previewLibraryName = pluginSettings.get('previewLibraryName');

        model.examplePageUrl = getPath({
          apiPath,
          libraryName: previewLibraryName || libraryName,
          pathPrefix,
          assetId: `builder-preview-${model.name}`,
        });
        await appState.models.update(model, false);
      } catch (e) {
        console.error('error syncing model entries', e);
        appState.snackBar.show('Error syncing model entries, check console');
      }
    } else {
      const webhooks = JSON.parse(JSON.stringify(model.webhooks));
      webhooks.splice(webhookIndex, 1);
      try {
        await saveModelWebhooks(model.id, webhooks);
        model.webhooks = webhooks;
      } catch (e) {
        console.error('error removing SFCC webhook', e);
        appState.snackBar.show('Error removing SFCC webhook, check console');
      }
    }
    appState.globalState.showGlobalBlockingLoadingIndicator = false;
  },
});
