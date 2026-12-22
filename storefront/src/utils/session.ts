const SESSION_KEY = 'acx_anon_session_v1';

export function getStoreSessionId(): string {
  try {
    let existing = localStorage.getItem(SESSION_KEY);
    if (!existing) {
      existing = `acx-s-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 9)}`;
      localStorage.setItem(SESSION_KEY, existing);
    }
    return existing;
  } catch {
    return 'acx-guest-session';
  }
}
