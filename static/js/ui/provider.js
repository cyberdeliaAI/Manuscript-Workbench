// Browser credentials are scoped to the endpoint's scheme, host and port.
import { AI_PROVIDERS } from '../core/ai-stream.js';
import { $ } from './dom.js';
import { storage } from './storage.js';

export function currentAiProvider() {
  return AI_PROVIDERS[$('#lmProvider').value] || AI_PROVIDERS.custom;
}

function endpointUrl() {
  const base = $('#lmBase').value.trim() || currentAiProvider().base;
  try {
    const url = new URL(base.includes('://') ? base : 'http://' + base);
    if (['http:', 'https:'].includes(url.protocol) && !url.username && !url.password) return url;
  } catch {}
  return null;
}

let displayedOrigin;
const keyField = $('#lmApiKey');
export function refreshProviderKey() {
  const origin = endpointUrl()?.origin;
  keyField.disabled = !origin;
  if (origin !== displayedOrigin) {
    keyField.value = origin ? storage.get('apiKey.' + origin) || '' : '';
    displayedOrigin = origin;
  }
}

keyField.addEventListener('input', () => {
  if (!displayedOrigin || displayedOrigin !== endpointUrl()?.origin) return;
  const name = 'apiKey.' + displayedOrigin;
  if (keyField.value) storage.set(name, keyField.value);
  else storage.remove(name);
});
$('#lmBase').addEventListener('input', refreshProviderKey);

export function providerConnection() {
  const url = endpointUrl();
  return {
    provider: $('#lmProvider').value,
    base_url: url?.href || $('#lmBase').value,
    api_key: url && url.origin === displayedOrigin ? keyField.value : '',
  };
}
