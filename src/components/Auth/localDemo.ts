// Only the local preview has a separate, read-only demonstration server.
export function localDemoLink(identifier: string) {
  if (!import.meta.env.DEV || typeof window === 'undefined') return null;
  const { hostname, port } = window.location;
  if (!['127.0.0.1', 'localhost'].includes(hostname) || port !== '5187') return null;
  return identifier.trim().toLowerCase() === 'admin@demo.test'
    ? 'http://127.0.0.1:5198/portal'
    : null;
}
