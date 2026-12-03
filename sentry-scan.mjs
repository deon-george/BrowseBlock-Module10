export async function scanWithSentry() {
    const response = await chrome.runtime.sendMessage({ action: 'scanWithSentry' });
    if (!response?.results) throw new Error(response?.error || 'Sentry scan unavailable');
    return response.results;
}
