// Permission risk definitions
const HIGH_RISK_PERMS = [
    'debugger',
    'management',
    'system.memory',
    'system.storage',
    'system.cpu',
    'privacy',
    'enterprise',
    'nativeMessaging'
];

const MEDIUM_RISK_PERMS = [
    'tabs',
    'cookies',
    'webRequest',
    'webRequestBlocking',
    'webRequestAuthProvider',
    'scripting',
    'contentSettings',
    'downloads',
    'bookmarks',
    'history',
    'topSites',
    'pageCapture',
    'proxy',
    'notifications',
    'clipboardWrite',
    'unlimitedStorage'
];

const BROAD_HOST_PERMS = [
    '<all_urls>',
    '*://*/*',
    'http://*/*',
    'https://*/*'
];

export function analyzeExtension(extension) {
    const permissions = extension.permissions || [];
    const hostPermissions = extension.hostPermissions || [];
    const allPerms = [...permissions, ...hostPermissions];

    let riskScore = 0;
    let riskLevel = 'low';
    let riskFactors = [];

    // Analyze high risk permissions
    HIGH_RISK_PERMS.forEach(perm => {
        if (permissions.includes(perm)) {
            riskScore += 3;
            riskFactors.push(`High-risk permission: ${perm}`);
        }
    });

    // Analyze medium risk permissions
    MEDIUM_RISK_PERMS.forEach(perm => {
        if (permissions.includes(perm) && !HIGH_RISK_PERMS.includes(perm)) {
            riskScore += 2;
            riskFactors.push(`Medium-risk permission: ${perm}`);
        }
    });

    // Analyze broad host permissions
    BROAD_HOST_PERMS.forEach(perm => {
        if (hostPermissions.includes(perm) || permissions.includes(perm)) {
            riskScore += 2;
            riskFactors.push(`Broad host access: ${perm} (can access data on many sites)`);
        }
    });

    // Check for dangerous combinations
    if (permissions.includes('scripting') &&
        (hostPermissions.includes('<all_urls>') || hostPermissions.includes('*://*/*'))) {
        riskScore += 2;
        riskFactors.push('Dangerous combo: scripting + broad host access');
    }

    if (permissions.includes('webRequest') &&
        (hostPermissions.includes('<all_urls>') || hostPermissions.includes('*://*/*'))) {
        riskScore += 1;
        riskFactors.push('Observes network requests across sites');
    }

    if (permissions.includes('debugger')) {
        riskScore += 4;
        riskFactors.push('EXTREMELY HIGH RISK: debugger access to browser targets');
    }

    // Determine risk level
    if (riskScore >= 6) {
        riskLevel = 'high';
    } else if (riskScore >= 3) {
        riskLevel = 'medium';
    } else {
        riskLevel = 'low';
    }

    // Add general information
    if (riskFactors.length === 0) {
        riskFactors.push('No notable high-risk permissions detected');
    }

    return {
        ...extension,
        riskScore,
        riskLevel,
        riskFactors,
        allPermissions: allPerms
    };
}
