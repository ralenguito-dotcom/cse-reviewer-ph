export const APP_VERSION: string =
  import.meta.env.VITE_APP_VERSION || '1.0.0';

/**
 * Set via GitHub Actions automatically (VITE_GITHUB_REPO="owner/repo")
 * or in your local .env file to enable in-app GitHub Releases auto-updates.
 */
export const GITHUB_REPO: string =
  import.meta.env.VITE_GITHUB_REPO || 'ralenguito-dotcom/cse-reviewer-ph';

/**
 * Optional custom JSON update manifest URL ({ version, apkUrl, notes }).
 * Used if you host your APK outside GitHub Releases.
 */
export const UPDATE_MANIFEST_URL: string =
  import.meta.env.VITE_UPDATE_MANIFEST_URL || '';
