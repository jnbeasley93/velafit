// Update check. Each build is stamped with its commit sha (vite.config.js) and
// publishes /version.json. A running copy compares its own stamp to the file.

export const CURRENT_VERSION = import.meta.env.VITE_APP_VERSION;

// Fetches the deployed version, or null when it cannot be read (offline, or a
// host that answers with the app shell instead of JSON).
export async function fetchDeployedVersion() {
  try {
    const res = await fetch(`/version.json?t=${Date.now()}`, { cache: 'no-store' });
    if (!res.ok) return null;
    const data = await res.json();
    return typeof data?.version === 'string' && data.version ? data.version : null;
  } catch {
    return null;
  }
}
