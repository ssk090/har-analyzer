/**
 * HAR Analyzer Extension - Main Popup Logic
 */

// DOM Elements
const apiKeyInput = document.getElementById('apiKey');
const toggleApiKeyBtn = document.getElementById('toggleApiKey');
const saveApiKeyBtn = document.getElementById('saveApiKey');
const dropZone = document.getElementById('dropZone');
const fileInput = document.getElementById('fileInput');
const fileNameDisplay = document.getElementById('fileName');
const analyzeBtn = document.getElementById('analyzeBtn');
const resultsSection = document.getElementById('resultsSection');
const summaryDiv = document.getElementById('summary');
const issuesListDiv = document.getElementById('issuesList');
const errorDisplay = document.getElementById('errorDisplay');

// State
let harData = null;
let apiKey = '';

// Initialize
document.addEventListener('DOMContentLoaded', init);

async function init() {
    // Load saved API key
    const stored = await chrome.storage.local.get(['geminiApiKey']);
    if (stored.geminiApiKey) {
        apiKey = stored.geminiApiKey;
        apiKeyInput.value = apiKey;
    }
    setupEventListeners();
}

function setupEventListeners() {
    // API Key toggle visibility
    toggleApiKeyBtn.addEventListener('click', () => {
        const isPassword = apiKeyInput.type === 'password';
        apiKeyInput.type = isPassword ? 'text' : 'password';
        toggleApiKeyBtn.textContent = isPassword ? '🔒' : '👁️';
    });

    // Save API Key
    saveApiKeyBtn.addEventListener('click', async () => {
        apiKey = apiKeyInput.value.trim();
        if (apiKey) {
            await chrome.storage.local.set({ geminiApiKey: apiKey });
            showToast('API key saved!');
        }
    });

    // Drag and drop
    dropZone.addEventListener('dragover', (e) => {
        e.preventDefault();
        dropZone.classList.add('drag-over');
    });

    dropZone.addEventListener('dragleave', () => {
        dropZone.classList.remove('drag-over');
    });

    dropZone.addEventListener('drop', (e) => {
        e.preventDefault();
        dropZone.classList.remove('drag-over');
        const file = e.dataTransfer.files[0];
        if (file) handleFile(file);
    });

    // Click to upload
    dropZone.addEventListener('click', () => fileInput.click());
    fileInput.addEventListener('change', (e) => {
        const file = e.target.files[0];
        if (file) handleFile(file);
    });

    // Analyze button
    analyzeBtn.addEventListener('click', analyzeHAR);
}

async function handleFile(file) {
    if (!file.name.endsWith('.har')) {
        showError('Please upload a valid HAR file');
        return;
    }

    try {
        const text = await file.text();
        harData = JSON.parse(text);
        fileNameDisplay.textContent = `✓ ${file.name} loaded`;
        analyzeBtn.disabled = false;
        hideError();
        hideResults();
    } catch (err) {
        showError('Failed to parse HAR file. Make sure it\'s valid JSON.');
        harData = null;
        analyzeBtn.disabled = true;
    }
}

async function analyzeHAR() {
    if (!harData) {
        showError('Please upload a HAR file first');
        return;
    }

    setLoading(true);
    hideError();
    hideResults();

    try {
        const analyzer = new HARAnalyzer(harData);
        let response = null;

        // Try Gemini API if key is provided
        if (apiKey) {
            const prompt = analyzer.generateAnalysisPrompt();
            response = await callGeminiAPI(prompt);
        }

        // Fallback to local analysis
        if (!response) {
            console.log('Using local analysis');
            response = performLocalAnalysis(harData);
        }

        displayResults(response);
    } catch (err) {
        console.error('Analysis error:', err);
        // Try local analysis as last resort
        try {
            const localResult = performLocalAnalysis(harData);
            displayResults(localResult);
        } catch (localErr) {
            showError(`Analysis failed: ${err.message}`);
        }
    } finally {
        setLoading(false);
    }
}

async function callGeminiAPI(prompt) {
    const models = ['gemini-2.0-flash', 'gemini-pro'];

    for (const model of models) {
        try {
            const endpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${apiKey}`;
            console.log(`Trying model: ${model}`);

            const response = await fetch(endpoint, {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    contents: [{ parts: [{ text: prompt }] }],
                    generationConfig: { temperature: 0.7, maxOutputTokens: 1024 }
                })
            });

            if (!response.ok) {
                const error = await response.json();
                const errorMsg = error.error?.message || 'API failed';
                console.warn(`${model} failed:`, errorMsg);
                if (errorMsg.includes('quota') || errorMsg.includes('not found') || response.status === 429) {
                    continue;
                }
                throw new Error(errorMsg);
            }

            const data = await response.json();
            const text = data.candidates?.[0]?.content?.parts?.[0]?.text;
            if (!text) continue;

            let jsonText = text;
            const jsonMatch = text.match(/```(?:json)?\s*([\s\S]*?)```/);
            if (jsonMatch) jsonText = jsonMatch[1];

            return JSON.parse(jsonText.trim());
        } catch (err) {
            console.warn(`${model} error:`, err.message);
            continue;
        }
    }
    return null;
}

function performLocalAnalysis(harData) {
    const analyzer = new HARAnalyzer(harData);
    const summary = analyzer.getSummary();
    const issues = [];

    summary.failedRequests.forEach(req => {
        if (req.status >= 500) {
            issues.push({
                type: 'BACKEND',
                title: `Server Error ${req.status}`,
                description: `${req.method} ${analyzer.truncateUrl(req.url, 50)} returned ${req.status}`,
                recommendation: 'Check server logs. This is a server-side error.'
            });
        } else if (req.status >= 400) {
            issues.push({
                type: req.status === 401 || req.status === 403 ? 'BACKEND' : 'UI',
                title: `Error ${req.status}`,
                description: `${req.method} ${analyzer.truncateUrl(req.url, 50)}`,
                recommendation: req.status === 404 ? 'Check endpoint URL.' : 'Verify request parameters.'
            });
        }
    });

    if (summary.slowRequests.length > 0) {
        issues.push({
            type: 'PERFORMANCE',
            title: `${summary.slowRequests.length} Slow Request(s)`,
            description: `Slowest: ${summary.slowRequests[0].time}ms`,
            recommendation: 'Optimize slow endpoints or add caching.'
        });
    }

    if (summary.blockedRequests.length > 0 || summary.corsIssues.length > 0) {
        issues.push({
            type: 'DEVOPS',
            title: 'Network/CORS Issues',
            description: `${summary.blockedRequests.length} blocked, ${summary.corsIssues.length} CORS issues`,
            recommendation: 'Check CORS headers and browser extensions.'
        });
    }

    let summaryText = `Analyzed ${summary.totalRequests} requests. `;
    if (issues.length === 0) summaryText = `✅ ${summary.totalRequests} requests analyzed. No issues found!`;
    else summaryText += `Found ${issues.length} issue(s). (Local analysis)`;

    return { summary: summaryText, issues };
}

function displayResults(results) {
    resultsSection.classList.remove('hidden');
    summaryDiv.innerHTML = `<h3>📊 Summary</h3><p>${results.summary || 'Analysis complete'}</p>`;
    issuesListDiv.innerHTML = '';

    if (!results.issues || results.issues.length === 0) {
        issuesListDiv.innerHTML = `
          <div class="issue-card" style="border-color: var(--success)">
            <div class="issue-header">
              <span class="issue-type" style="background: rgba(158, 206, 106, 0.2); color: var(--success)">✓ ALL GOOD</span>
            </div>
            <p class="issue-description">No significant issues found.</p>
          </div>`;
        return;
    }

    results.issues.forEach(issue => {
        const typeClass = issue.type.toLowerCase();
        const icons = { 'BACKEND': '🔧', 'UI': '🎨', 'DEVOPS': '⚙️', 'PERFORMANCE': '⚡' };
        const icon = icons[issue.type.toUpperCase()] || '❓';

        const card = document.createElement('div');
        card.className = `issue-card ${typeClass}`;
        card.innerHTML = `
          <div class="issue-header">
            <span class="issue-type ${typeClass}">${icon} ${issue.type}</span>
            <span class="issue-title">${issue.title}</span>
          </div>
          <p class="issue-description">${issue.description}</p>
          ${issue.recommendation ? `<div class="issue-recommendation"><strong>💡</strong> ${issue.recommendation}</div>` : ''}`;
        issuesListDiv.appendChild(card);
    });
}

function setLoading(loading) {
    analyzeBtn.disabled = loading;
    const btnText = analyzeBtn.querySelector('.btn-text');
    const spinner = analyzeBtn.querySelector('.spinner');
    btnText.textContent = loading ? 'Analyzing...' : 'Analyze HAR File';
    spinner.classList.toggle('hidden', !loading);
}

function showError(message) {
    errorDisplay.textContent = message;
    errorDisplay.classList.remove('hidden');
}

function hideError() { errorDisplay.classList.add('hidden'); }
function hideResults() { resultsSection.classList.add('hidden'); }

function showToast(message) {
    saveApiKeyBtn.textContent = '✓ Saved!';
    saveApiKeyBtn.style.background = 'var(--success)';
    setTimeout(() => {
        saveApiKeyBtn.textContent = 'Save Key';
        saveApiKeyBtn.style.background = '';
    }, 1500);
}
