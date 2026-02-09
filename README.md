# HAR Analyzer

A lightweight Chrome extension that helps you inspect HAR (HTTP Archive) files and quickly spot likely issues.

It can classify problems into:
- **Backend**
- **UI**
- **DevOps**
- **Performance**

If you add a Gemini API key, the extension provides richer AI-assisted analysis. Without a key, it still works using local rule-based checks.

![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-4285F4?logo=googlechrome&logoColor=white)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-success)
![Gemini AI](https://img.shields.io/badge/Powered%20by-Gemini%20AI-blue)

## Why use this?

Debugging network issues from raw HAR files is noisy and time-consuming. HAR Analyzer gives you a faster first pass by:
- flagging important failures,
- grouping issues by category,
- and suggesting what to check next.

## Features

- **HAR upload via drag-and-drop**
- **Automatic issue categorization** (Backend, UI, DevOps, Performance)
- **Actionable recommendations** for each issue
- **AI-assisted analysis** with Gemini (optional)
- **Local fallback analysis** when no API key is configured
- **Local API key storage** in Chrome

## What it detects

| Category | Examples |
|---|---|
| **Backend** | 5xx errors, auth failures, API response issues |
| **UI** | 4xx errors, missing assets (404) |
| **DevOps** | CORS problems, blocked/cancelled requests, network failures |
| **Performance** | Slow requests, timing bottlenecks |

---

## Installation

### Load extension from source

1. Clone this repository:
   ```bash
   git clone https://github.com/ssk090/har-analyzer.git
   ```
2. Open Chrome and go to `chrome://extensions/`
3. Enable **Developer mode**
4. Click **Load unpacked**
5. Select the project folder

### (Optional) Add Gemini API key

1. Open [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Generate an API key
3. Open the extension popup
4. Paste your key and save

> You can use the extension without a key. AI mode just gives deeper analysis.

---

## Usage

1. Export HAR from Chrome DevTools:
   - Open DevTools (`F12` or `Cmd+Option+I`)
   - Go to **Network**
   - Right-click request list → **Save all as HAR with content**
2. Open the HAR Analyzer extension popup
3. Upload your HAR file
4. Click **Analyze HAR File**
5. Review categorized issues and recommendations

---

## How analysis works

1. **Parse HAR**
   - Reads entries, status codes, timings, and request outcomes
2. **Analyze**
   - If API key exists: sends summarized data to Gemini for deeper insights
   - Otherwise: runs local rule-based checks
3. **Return report**
   - Issues grouped by category with suggested next steps

---

## Project structure

```text
har-analyzer/
├── manifest.json
├── popup/
│   ├── popup.html
│   ├── popup.css
│   └── popup.js
├── utils/
│   └── har-analyzer.js
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── devtools/ (reserved for future integration)
```

---

## Privacy

- HAR files are processed locally in the browser
- API keys stay in Chrome local storage
- Only summarized analysis data is sent to Gemini (when enabled)

---

## Gemini model fallback

The extension currently attempts:
- `gemini-2.0-flash` (primary)
- `gemini-pro` (fallback)

---

## Contributing

Contributions are welcome:
- report bugs,
- suggest improvements,
- open pull requests.

## License

MIT
