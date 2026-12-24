/**
 * Secure Backend Resume Service (Goal 5)
 * All storage keys and API secrets are securely retained on the backend microservice.
 * Frontend clients retrieve the file directly via backend streaming endpoint.
 */

import { fetchWithTimeout } from './httpClient.js';

import { DR_GATEWAY_URL } from './serviceUrls.js';

const BACKEND_URL = import.meta.env?.VITE_BACKEND_URL || DR_GATEWAY_URL;

export function sanitizeResumeFilename(rawName, fallback = 'Srikanth_Yepalagunta_Resume.pdf') {
  const safeFallback =
    typeof fallback === 'string' && fallback.trim() && !/[/\\<>:"|?*\x00-\x1f]/.test(fallback)
      ? fallback.trim()
      : 'Srikanth_Yepalagunta_Resume.pdf';
  if (typeof rawName !== 'string' || !rawName.trim()) {
    return safeFallback;
  }
  const cleaned = rawName
    .replace(/['"]/g, '')
    .replace(/\.\.+/g, '_')
    .replace(/[/\\<>:"|?*\x00-\x1f\x7f\u202a-\u202e\u2066-\u2069]/g, '_')
    .trim()
    .slice(0, 120);
  if (!cleaned || /^[._]+$/.test(cleaned)) {
    return safeFallback;
  }
  return cleaned;
}

export function getResumeDownloadUrl() {
  return `${BACKEND_URL}/api/resume/download`;
}

export async function fetchResumeBlob() {
  const url = getResumeDownloadUrl();
  const response = await fetchWithTimeout(url, {}, 25000);

  if (!response.ok) {
    throw new Error(`Failed to fetch resume: HTTP ${response.status}`);
  }

  return response.blob();
}

export async function triggerResumeDownload(defaultFilename = 'Srikanth_Yepalagunta_Resume.pdf') {
  try {
    const url = getResumeDownloadUrl();
    const response = await fetchWithTimeout(url, {}, 25000);
    if (!response.ok) {
      throw new Error(`Failed to fetch resume: HTTP ${response.status}`);
    }

    let filename = sanitizeResumeFilename(defaultFilename);
    const disposition = response.headers?.get?.('content-disposition');
    if (disposition && disposition.includes('filename=')) {
      const match = disposition.match(/filename[^;=\n]*=((['"]).*?\2|[^;\n]*)/);
      if (match && match[1]) {
        filename = sanitizeResumeFilename(match[1], filename);
      }
    }

    const blob = await response.blob();
    if (!blob || blob.size === 0) {
      throw new Error('Received empty resume file.');
    }
    const blobUrl = window.URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = blobUrl;
    link.setAttribute('download', filename);
    document.body.appendChild(link);
    link.click();
    link.remove();
    window.URL.revokeObjectURL(blobUrl);
    return { downloaded: true, filename };
  } catch (err) {
    if (import.meta.env?.DEV) {
      console.warn('Direct stream fallback for resume:', err);
    }
    window.open(getResumeDownloadUrl(), '_blank', 'noopener,noreferrer');
    return { downloaded: false, fallback: true };
  }
}
