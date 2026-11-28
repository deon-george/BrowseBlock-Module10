// Extension Abuse Analyzer - Firefox Background Script
// Provides analysis utilities and handles extension lifecycle

browser.runtime.onInstalled.addListener((details) => {
    console.log('Extension Abuse Analyzer installed:', details.reason);
    
    if (details.reason === 'install') {
        // Initialize with welcome message or setup
        console.log('First time installation');
    }
});

browser.runtime.onStartup.addListener(() => {
    console.log('Extension Abuse Analyzer started');
});

// Optional: Expose messaging API for future extensions
browser.runtime.onMessage.addListener((request) => {
    if (request?.action === 'getExtensionInfo' && request.extensionId) {
        return browser.management.get(request.extensionId).then(
            extension => ({ extension }),
            error => ({ error: error.message })
        );
    }
});
