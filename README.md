# 🔍 HAR Analyzer - AI Debug Assistant

A Chrome extension that analyzes HAR (HTTP Archive) files using AI to automatically identify and categorize network issues as **Backend**, **UI**, **DevOps**, or **Performance** problems.

![Chrome Extension](https://img.shields.io/badge/Chrome-Extension-4285F4?logo=googlechrome&logoColor=white)
![Manifest V3](https://img.shields.io/badge/Manifest-V3-success)
![Gemini AI](https://img.shields.io/badge/Powered%20by-Gemini%20AI-blue)

## ✨ Features

- **🤖 AI-Powered Analysis** - Uses Google's Gemini API for intelligent issue detection
- **📊 Comprehensive Reports** - Categorizes issues by type (Backend, UI, DevOps, Performance)
- **💡 Actionable Recommendations** - Get specific suggestions on how to fix each issue
- **🔄 Fallback Analysis** - Local analysis when API is unavailable
- **🎯 Drag & Drop Upload** - Easy HAR file upload with drag and drop support
- **🔐 Secure API Key Storage** - Your Gemini API key is stored locally in Chrome

## 📋 What It Detects

| Category | Issues Detected |
|----------|----------------|
| **Backend** | Server errors (5xx), authentication failures (401/403), API errors |
| **UI** | Client errors (4xx), missing resources (404) |
| **DevOps** | CORS issues, blocked requests, network failures |
| **Performance** | Slow requests (>2s), timing bottlenecks |

## 🚀 Installation

### From Source

1. Clone or download this repository
2. Open Chrome and navigate to `chrome://extensions/`
3. Enable **Developer mode** (toggle in top right)
4. Click **Load unpacked**
5. Select the `har-analyzer` folder

### Getting a Gemini API Key (Optional)

1. Visit [Google AI Studio](https://aistudio.google.com/app/apikey)
2. Create or sign in to your Google account
3. Generate a new API key
4. Paste the key in the extension popup

> **Note:** The extension works without an API key using local analysis, but AI-powered analysis provides more detailed insights.

## 📖 Usage

1. **Export a HAR file** from Chrome DevTools:
   - Open DevTools (`F12` or `Cmd+Option+I`)
   - Go to the **Network** tab
   - Right-click → **Save all as HAR with content**

2. **Open the extension** by clicking its icon in the Chrome toolbar

3. **Upload your HAR file** via drag & drop or file browser

4. **Click "Analyze HAR File"** to start the analysis

5. **Review the results** - issues are categorized and include recommendations

## 🛠️ Project Structure

```
har-analyzer/
├── manifest.json          # Chrome extension manifest (V3)
├── popup/
│   ├── popup.html         # Extension popup UI
│   ├── popup.css          # Styling
│   └── popup.js           # Main popup logic & API calls
├── utils/
│   └── har-analyzer.js    # HAR parsing & analysis utilities
├── icons/
│   ├── icon16.png
│   ├── icon48.png
│   └── icon128.png
└── devtools/              # (Reserved for future DevTools integration)
```

## ⚙️ How It Works

1. **HAR Parsing** - The `HARAnalyzer` class extracts key metrics from your HAR file:
   - Failed requests (4xx/5xx status codes)
   - Slow requests (>2 seconds)
   - Blocked/cancelled requests
   - CORS issues
   - Timing statistics

2. **AI Analysis** - If a Gemini API key is provided:
   - Creates a concise prompt with network data
   - Sends to Gemini API for intelligent analysis
   - Parses JSON response with categorized issues

3. **Local Fallback** - When API is unavailable:
   - Performs rule-based local analysis
   - Categorizes issues based on status codes and timing

## 🔒 Privacy

- **No external data sharing** without explicit API key configuration
- API keys are stored locally in Chrome's storage
- HAR files are processed locally in your browser
- Only summarized data (not full HAR content) is sent to Gemini API

## 🧪 Supported Gemini Models

The extension tries multiple models for compatibility:
- `gemini-2.0-flash` (primary)
- `gemini-pro` (fallback)

## 📝 License

MIT License - Feel free to use, modify, and distribute.

## 🤝 Contributing

Contributions are welcome! Feel free to:
- Report bugs
- Suggest new features
- Submit pull requests

---

**Made with ❤️ for debugging network issues faster**
