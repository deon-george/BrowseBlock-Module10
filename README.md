# Extension Abuse Analyzer

A Firefox Manifest V3 extension that examines the permissions of installed extensions. It uses `browser.management` to discover extensions and classify their risk based on the permissions Firefox reports.

## Overview

This extension provides:
- **Stage 1:** Discovery of installed extensions that Firefox exposes (excluding themes and the analyzer itself)
- **Stage 2:** Permission analysis and risk classification based on dangerous permission patterns

## Features

### Permission Risk Analysis

The analyzer evaluates extensions against known high-risk permissions and capability patterns:

| Permission/Capability | Why it deserves review | Scoring weight |
|------------------------|------------------------|------------|
| `tabs` | Can expose information about browser tabs and their URLs | 2 points |
| `cookies` | Can access cookies for permitted domains | 2 points |
| `webRequest` | Can observe certain network-request information, subject to API restrictions | 2 points |
| `webRequestBlocking` | Can modify or block requests when paired with `webRequest` and the relevant host access | 2 points |
| `scripting` | Can inject scripts into permitted pages | 2 points |
| `management`, `nativeMessaging`, `privacy` | Can manage add-ons, communicate with a native application, or change browser privacy settings | 3 points each |
| Broad host permissions (`<all_urls>`, `*://*/*`, etc.) | May allow access to data on many websites | 2 points per pattern |

The combined score determines the rating. Scores of 0–2 are Low, 3–5 are Medium, and 6 or more are High.

### Additional Risk Factors Detected

- Dangerous combinations (scripting with broad host access, webRequest with broad host access)
- Extensions with missing permission details are marked **Unrated**

### User Interface

- Clean, intuitive popup interface
- Risk summary dashboard (High, Medium, Low, and Unrated counts)
- Filter by risk level
- Detailed extension cards showing:
  - Extension name, version, ID, type
  - Description
  - Permissions and host permissions (color-coded)
  - Risk analysis breakdown
  - Enabled/Disabled status
  - Install type

## Installation (Development)

1. Clone or download this repository.
2. In Firefox, open `about:debugging#/runtime/this-firefox`.
3. Click **Load Temporary Add-on…** and select the repository's `manifest.json`.
4. Open **Extension Abuse Analyzer** from the Firefox Extensions menu.

The temporary add-on stays installed until Firefox restarts. Select **Reload** on the debugging page after editing the extension files.

## Usage

1. Click the Extension Abuse Analyzer icon in the toolbar
2. Click **Scan Installed Extensions** to discover and analyze extensions available through Firefox's management API
3. Review the summary dashboard for overall risk distribution
4. Use the risk filter to focus on high-risk extensions
5. Examine individual extension cards for detailed permission breakdown and risk factors

## Files

- `manifest.json` - Extension manifest (Manifest V3)
- `popup.html` - Main UI
- `popup.js` - Core logic for scanning and analysis
- `styles.css` - Styling
- `background.js` - Firefox background script
- `icons/` - Extension icons
- `README.md` - Documentation
- `.gitignore` - Git ignore rules

## Important Notes

- This extension requires the `management` permission to read installed extension metadata
- It excludes itself from analysis to avoid self-reporting
- Themes are excluded from analysis as they don't pose the same permission risks
- Analysis runs locally in Firefox. The analyzer does not send data to an external service.
- Firefox's management API omits system add-ons and can omit permission details for disabled extensions.

## Limitations

- Risk scores reflect the permission metadata returned by Firefox. An extension's behavior and access granted only in specific contexts may differ from what the score suggests.
- The `management` API permission means this extension itself has elevated access (necessary for its function)

## Security Considerations

This is a security analysis tool. Be cautious when installing and using it. The tool itself requests the `management` permission - only use versions from trusted sources.

## License

Open source - feel free to modify and distribute.
