/**
 * HAR File Analysis Utilities
 * Extracts and summarizes key information from HAR files
 */

class HARAnalyzer {
    constructor(harData) {
        this.har = harData;
        this.entries = harData?.log?.entries || [];
    }

    /**
     * Get a summary of the HAR file for AI analysis
     */
    getSummary() {
        return {
            totalRequests: this.entries.length,
            failedRequests: this.getFailedRequests(),
            slowRequests: this.getSlowRequests(),
            blockedRequests: this.getBlockedRequests(),
            corsIssues: this.getCORSIssues(),
            timingStats: this.getTimingStats(),
            statusCodeBreakdown: this.getStatusCodeBreakdown(),
            resourceTypeBreakdown: this.getResourceTypeBreakdown()
        };
    }

    /**
     * Get all failed requests (4xx, 5xx status codes)
     */
    getFailedRequests() {
        return this.entries
            .filter(entry => entry.response?.status >= 400)
            .map(entry => ({
                url: this.truncateUrl(entry.request?.url),
                method: entry.request?.method,
                status: entry.response?.status,
                statusText: entry.response?.statusText,
                time: Math.round(entry.time),
                responseBody: this.getResponseBodyPreview(entry)
            }));
    }

    /**
     * Get slow requests (> 2000ms)
     */
    getSlowRequests(threshold = 2000) {
        return this.entries
            .filter(entry => entry.time > threshold)
            .map(entry => ({
                url: this.truncateUrl(entry.request?.url),
                method: entry.request?.method,
                time: Math.round(entry.time),
                status: entry.response?.status,
                timings: entry.timings
            }))
            .sort((a, b) => b.time - a.time)
            .slice(0, 10);
    }

    /**
     * Get blocked or cancelled requests
     */
    getBlockedRequests() {
        return this.entries
            .filter(entry =>
                entry.response?.status === 0 ||
                entry.response?._error ||
                entry.timings?.blocked === -1
            )
            .map(entry => ({
                url: this.truncateUrl(entry.request?.url),
                method: entry.request?.method,
                error: entry.response?._error || 'Blocked/Cancelled'
            }));
    }

    /**
     * Detect potential CORS issues
     */
    getCORSIssues() {
        return this.entries
            .filter(entry => {
                const responseHeaders = entry.response?.headers || [];
                const hasCorsError = entry.response?.status === 0;
                const isOptionsRequest = entry.request?.method === 'OPTIONS';
                const missingCorsHeader = !responseHeaders.some(
                    h => h.name.toLowerCase() === 'access-control-allow-origin'
                );
                return hasCorsError || (isOptionsRequest && entry.response?.status >= 400);
            })
            .map(entry => ({
                url: this.truncateUrl(entry.request?.url),
                method: entry.request?.method,
                status: entry.response?.status
            }));
    }

    /**
     * Get timing statistics
     */
    getTimingStats() {
        if (this.entries.length === 0) return null;

        const times = this.entries.map(e => e.time || 0);
        const sorted = [...times].sort((a, b) => a - b);

        return {
            total: Math.round(times.reduce((a, b) => a + b, 0)),
            average: Math.round(times.reduce((a, b) => a + b, 0) / times.length),
            median: Math.round(sorted[Math.floor(sorted.length / 2)]),
            max: Math.round(Math.max(...times)),
            min: Math.round(Math.min(...times)),
            p95: Math.round(sorted[Math.floor(sorted.length * 0.95)])
        };
    }

    /**
     * Get breakdown by status code
     */
    getStatusCodeBreakdown() {
        const breakdown = {};
        this.entries.forEach(entry => {
            const status = entry.response?.status || 'unknown';
            const category = this.getStatusCategory(status);
            breakdown[category] = (breakdown[category] || 0) + 1;
        });
        return breakdown;
    }

    /**
     * Get breakdown by resource type
     */
    getResourceTypeBreakdown() {
        const breakdown = {};
        this.entries.forEach(entry => {
            const type = entry._resourceType || this.inferResourceType(entry);
            breakdown[type] = (breakdown[type] || 0) + 1;
        });
        return breakdown;
    }

    /**
     * Helper: Get status category
     */
    getStatusCategory(status) {
        if (status >= 500) return '5xx (Server Error)';
        if (status >= 400) return '4xx (Client Error)';
        if (status >= 300) return '3xx (Redirect)';
        if (status >= 200) return '2xx (Success)';
        if (status === 0) return 'Blocked/Failed';
        return 'Other';
    }

    /**
     * Helper: Infer resource type from URL/headers
     */
    inferResourceType(entry) {
        const url = entry.request?.url?.toLowerCase() || '';
        const contentType = entry.response?.headers?.find(
            h => h.name.toLowerCase() === 'content-type'
        )?.value || '';

        if (contentType.includes('json') || url.includes('/api/')) return 'api';
        if (contentType.includes('javascript') || url.endsWith('.js')) return 'script';
        if (contentType.includes('css') || url.endsWith('.css')) return 'stylesheet';
        if (contentType.includes('image')) return 'image';
        if (contentType.includes('font')) return 'font';
        if (contentType.includes('html')) return 'document';
        return 'other';
    }

    /**
     * Helper: Truncate URL for readability
     */
    truncateUrl(url, maxLength = 100) {
        if (!url) return '';
        if (url.length <= maxLength) return url;
        return url.substring(0, maxLength) + '...';
    }

    /**
     * Helper: Get response body preview
     */
    getResponseBodyPreview(entry, maxLength = 200) {
        try {
            const content = entry.response?.content?.text || '';
            if (!content) return null;

            // Try to parse as JSON for better formatting
            try {
                const json = JSON.parse(content);
                const preview = JSON.stringify(json, null, 2);
                return preview.length > maxLength
                    ? preview.substring(0, maxLength) + '...'
                    : preview;
            } catch {
                return content.length > maxLength
                    ? content.substring(0, maxLength) + '...'
                    : content;
            }
        } catch {
            return null;
        }
    }

    /**
     * Generate a concise analysis prompt for AI
     */
    generateAnalysisPrompt() {
        const summary = this.getSummary();

        // Create a compact prompt to minimize tokens
        let prompt = `Analyze this network data. Classify issues as BACKEND, UI, DEVOPS, or PERFORMANCE.

Stats: ${summary.totalRequests} requests, ${summary.failedRequests.length} failed, ${summary.slowRequests.length} slow
${summary.timingStats ? `Timing: avg ${summary.timingStats.average}ms, max ${summary.timingStats.max}ms` : ''}

Failed:
${summary.failedRequests.slice(0, 5).map(r => `${r.status} ${r.method} ${this.truncateUrl(r.url, 60)}`).join('\n') || 'None'}

Slow (>2s):
${summary.slowRequests.slice(0, 3).map(r => `${r.time}ms ${r.method} ${this.truncateUrl(r.url, 50)}`).join('\n') || 'None'}

Respond ONLY with this JSON:
{"summary":"brief summary","issues":[{"type":"BACKEND|UI|DEVOPS|PERFORMANCE","title":"title","description":"desc","recommendation":"fix"}]}`;

        return prompt;
    }
}

// Export for use in popup.js
if (typeof window !== 'undefined') {
    window.HARAnalyzer = HARAnalyzer;
}
