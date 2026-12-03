# Extension Abuse Analyzer

A Chrome Extension that analyzes installed Chrome extensions for permission risks and potential abuse vectors. This tool leverages the `chrome.management` API to discover installed extensions and performs risk assessment based on requested permissions.

## Overview

This extension provides:
- **Stage 1:** Discovery and enumeration of all installed Chrome extensions (excluding themes and self)
- **Stage 2:** Permission analysis and risk classification based on dangerous permission patterns

## Features

### Permission Risk Analysis

The analyzer evaluates extensions against known high-risk permissions and capability patterns:

| Permission/Capability | Why it deserves review | Risk Level |
|------------------------|------------------------|------------|
| `tabs` | Can expose information about browser tabs and their URLs | Medium |
| `cookies` | Can access cookies for permitted domains | Medium |
| `webRequest` | Can observe certain network-request information, subject to API restrictions | Medium |
| `scripting` | Can inject scripts into permitted pages | Medium |
| `debugger` | Grants powerful debugging access to browser targets | Very High |
| Broad host permissions (`<all_urls>`, `*://*/*`, etc.) | May allow access to data on many websites | Medium |
| Scripting + Broad host access | Dangerous combination enabling script injection across sites | High |

### Additional Risk Factors Detected

- High-risk permissions: `debugger`, `management`, `system.memory`, `system.storage`, `system.cpu`, `privacy`, `enterprise`, `nativeMessaging`
- Dangerous combinations (scripting with broad host access, webRequest with broad host access)
- Extensions requesting debugger access are flagged as extremely high risk

### User Interface

- Clean, intuitive popup interface
- Risk summary dashboard (High/Medium/Low risk counts)
- Filter by risk level
- Detailed extension cards showing:
  - Extension name, version, ID, type
  - Description
  - Permissions and host permissions (color-coded)
  - Risk analysis breakdown
  - Enabled/Disabled status
  - Install type

## Installation (Development)

Run these commands from the repository root to build BB Web with React 18 and Vite:

```sh
npm --prefix bb-web ci
npm --prefix bb-web run build
```

Open `chrome://extensions/`, enable **Developer mode**, and click **Load unpacked**. Select the repository root, which contains `manifest.json`. If the extension is already installed, use its **Reload** button.

## BB Web

Click **Open BB Web** in the extension popup. The dashboard opens in a Chrome tab owned by the extension and reads the current profile with `chrome.management.getAll()`. It displays every returned item, including disabled items, themes and the analyzer itself. Select an item to see its risk factors, Chrome permission warnings and complete metadata under **Full Chrome API response**.

Use **Refresh scan** after changing an installed item. The popup and dashboard share the same scoring rules. A score measures permission exposure and cannot establish whether an item is malicious. The dashboard keeps the inventory in the current tab and requires no backend.

Run the build again after editing the dashboard. The Vite dev server can open the UI shell, but live data requires launching the built page from the installed extension.

## Usage

1. Click the Extension Abuse Analyzer icon in the toolbar
2. Click "Scan Installed Extensions" to discover and analyze all installed extensions
3. Review the summary dashboard for overall risk distribution
4. Use the risk filter to focus on high-risk extensions
5. Examine individual extension cards for detailed permission breakdown and risk factors

## Files

- `manifest.json` - Extension manifest (Manifest V3)
- `popup.html` - Main UI
- `popup.js` - Popup scan and dashboard link
- `risk-analysis.mjs` - Shared permission scoring rules
- `bb-web/` - React dashboard and Vite build
- `styles.css` - Styling
- `background.js` - Service worker
- `icons/` - Extension icons
- `README.md` - Documentation
- `.gitignore` - Git ignore rules

## Important Notes

- This extension requires the `management` permission to read installed extension metadata
- The popup excludes itself and themes from its results
- Analysis is performed locally in the browser - no data is transmitted externally
- Results depend on what Chrome's management API exposes and may be subject to browser restrictions

## Limitations

- Cannot analyze extensions that are force-installed by policy in some enterprise environments
- Cannot detect runtime behavior, only static permission declarations
- Some extensions may have permissions that are context-dependent
- The `management` API permission means this extension itself has elevated access (necessary for its function)

## Security Considerations

This is a security analysis tool. Be cautious when installing and using it. The tool itself requests the `management` permission - only use versions from trusted sources.

## License

Open source - feel free to modify and distribute.

### Sentry verification
The packaged ID-to-reason map is derived from toborrm9's MalExt Sentry detailed CSV (2026-10-27 snapshot, https://github.com/toborrm9/malicious_extension_sentry). See sentry/LICENSE.md for CC BY 4.0 attribution and terms. Updates require replacing the packaged snapshot. Every listed extension ID is subject to disabling, including policy violations and unknown removal reasons. The popup and dashboard also display permission analysis independently.
