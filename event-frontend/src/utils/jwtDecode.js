// Minimal JWT payload decoder (browser-safe) to avoid adding external dependency.
export default function jwtDecode(token) {
  if (!token) return null;
  const parts = token.split('.');
  if (parts.length !== 3) return null;
  try {
    let payload = parts[1];
    // base64url -> base64
    payload = payload.replace(/-/g, '+').replace(/_/g, '/');
    // pad
    while (payload.length % 4) payload += '=';
    const decoded = atob(payload);
    return JSON.parse(decoded);
  } catch (e) {
    console.error('Failed to decode token', e);
    return null;
  }
}
