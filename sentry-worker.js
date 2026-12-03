let database;
function loadDatabase() {
    database ??= fetch(chrome.runtime.getURL('sentry/ids.json'))
        .then(response => {
            if (!response.ok) throw new Error('Could not load Sentry dataset');
            return response.json();
        }).catch(error => { database = undefined; throw error; });
    return database;
}

async function verify(info, ids) {
    if (info.type !== 'extension' || info.id === chrome.runtime.id)
        return { info, sentry: 'Outside scan scope' };
    if (!Object.hasOwn(ids, info.id)) return { info, sentry: 'No ID match' };
    const reason = ids[info.id];
    if (!info.enabled) return { info, sentry: reason + ' · Disabled' };
    try {
        await chrome.management.setEnabled(info.id, false);
        return { info: { ...info, enabled: false }, sentry: reason + ' · Disabled' };
    } catch (error) {
        return { info, sentry: reason + ' · Could not disable: ' + error.message };
    }
}

async function scanInstalled() {
    const ids = await loadDatabase();
    const results = [];
    for (const info of await chrome.management.getAll()) results.push(await verify(info, ids));
    return results;
}

function verifyChanged(info) {
    loadDatabase().then(ids => verify(info, ids)).catch(console.error);
}
chrome.management.onInstalled.addListener(verifyChanged);
chrome.management.onEnabled.addListener(verifyChanged);
chrome.runtime.onInstalled.addListener(() => scanInstalled().catch(console.error));
chrome.runtime.onStartup.addListener(() => scanInstalled().catch(console.error));
chrome.runtime.onMessage.addListener((request, sender, respond) => {
    if (request.action !== 'scanWithSentry') return;
    scanInstalled().then(results => respond({ results }), error => respond({ error: error.message }));
    return true;
});
