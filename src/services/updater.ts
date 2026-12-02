import { APP_VERSION, GITHUB_REPO, UPDATE_MANIFEST_URL } from '../config/appInfo';

export interface AppUpdateInfo {
  latestVersion: string;
  downloadUrl: string;
  releaseUrl: string;
  notes: string;
}

interface AndroidUpdaterBridgeApi {
  isSupported(): boolean;
  downloadAndInstallApk(apkUrl: string): void;
}

declare global {
  interface Window {
    AndroidUpdaterBridge?: AndroidUpdaterBridgeApi;
    __onApkUpdateProgress?: (pct: number) => void;
    __onApkUpdateError?: (msg: string) => void;
  }
}

export function isNativeUpdaterSupported(): boolean {
  try {
    return Boolean(window.AndroidUpdaterBridge?.isSupported());
  } catch {
    return false;
  }
}

function parseVersion(ver: string): number[] {
  return ver
    .replace(/^v/i, '')
    .split('-')[0]
    .split('.')
    .map((part) => parseInt(part, 10) || 0);
}

export function isNewerVersion(candidate: string, current: string): boolean {
  const a = parseVersion(candidate);
  const b = parseVersion(current);
  const len = Math.max(a.length, b.length);
  for (let i = 0; i < len; i++) {
    const diff = (a[i] ?? 0) - (b[i] ?? 0);
    if (diff > 0) return true;
    if (diff < 0) return false;
  }
  return false;
}

/**
 * Silently checks either a custom JSON manifest or GitHub Releases for a newer APK.
 * Returns null when offline, unconfigured, or already up to date.
 */
export async function checkForApkUpdate(): Promise<AppUpdateInfo | null> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return null;

  // 1. Custom JSON manifest ({ version, apkUrl, notes })
  if (UPDATE_MANIFEST_URL.trim()) {
    try {
      const res = await fetch(UPDATE_MANIFEST_URL.trim(), { cache: 'no-store' });
      if (res.ok) {
        const data = (await res.json()) as {
          version?: string;
          apkUrl?: string;
          notes?: string;
        };
        if (data.version && data.apkUrl && isNewerVersion(data.version, APP_VERSION)) {
          return {
            latestVersion: data.version.replace(/^v/i, ''),
            downloadUrl: data.apkUrl,
            releaseUrl: data.apkUrl,
            notes: (data.notes || '').slice(0, 180),
          };
        }
      }
    } catch {
      // Fall through
    }
  }

  // 2. GitHub Releases latest tag
  if (!GITHUB_REPO.trim()) return null;

  try {
    const res = await fetch(
      `https://api.github.com/repos/${GITHUB_REPO.trim()}/releases/latest`,
      {
        headers: { Accept: 'application/vnd.github+json' },
      }
    );
    if (!res.ok) return null;

    const data = (await res.json()) as {
      tag_name?: string;
      html_url?: string;
      body?: string;
      assets?: Array<{ name?: string; browser_download_url?: string }>;
    };

    const tag = data.tag_name?.trim();
    if (!tag || !isNewerVersion(tag, APP_VERSION)) {
      return null;
    }

    const apkAsset = data.assets?.find((a) =>
      a.name?.toLowerCase().endsWith('.apk')
    );

    return {
      latestVersion: tag.replace(/^v/i, ''),
      downloadUrl: apkAsset?.browser_download_url || data.html_url || '',
      releaseUrl: data.html_url || '',
      notes: (data.body || '').slice(0, 180),
    };
  } catch {
    return null;
  }
}

/**
 * Triggers 1-tap native Android APK download + Package Installer launch,
 * or falls back to opening the download URL in browser preview.
 */
export function startApkAutoUpdate(
  apkUrl: string,
  onProgress: (pct: number) => void,
  onError: (msg: string) => void
): void {
  if (isNativeUpdaterSupported() && window.AndroidUpdaterBridge) {
    window.__onApkUpdateProgress = (pct: number) => onProgress(pct);
    window.__onApkUpdateError = (msg: string) => onError(msg);
    try {
      window.AndroidUpdaterBridge.downloadAndInstallApk(apkUrl);
      return;
    } catch {
      // Fallback below
    }
  }
  window.open(apkUrl, '_blank', 'noopener,noreferrer');
}
