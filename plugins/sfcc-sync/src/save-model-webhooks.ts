import appState from '@builder.io/app-context';

/**
 * Model webhooks are server-held: `models.update` leaves them out, so they are saved through the
 * content-secrets endpoint. Masked URLs and headers sent back unchanged keep their saved values.
 */
export async function saveModelWebhooks(modelId: string, webhooks: any[]) {
  const res = await fetch(
    `${appState.config.apiRoot()}/api/v1/content-secrets/model-webhooks?apiKey=${
      appState.user.apiKey
    }&modelId=${encodeURIComponent(modelId)}`,
    {
      method: 'PUT',
      headers: { 'Content-Type': 'application/json', ...appState.user.authHeaders },
      body: JSON.stringify({ webhooks }),
    }
  );
  if (!res.ok) {
    const message = (await res.json().catch(() => null))?.message;
    throw new Error(message || `Saving webhooks failed (${res.status})`);
  }
}
