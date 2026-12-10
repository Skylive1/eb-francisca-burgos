export const category = (p) => (p.category || 'todos').trim().toLowerCase();
export const visiblePosts = (posts, filter) =>
  filter === 'todos' ? posts : posts.filter((p) => category(p) === filter.toLowerCase());
export function webUrl(raw) {
  try {
    const u = new URL(raw);
    return ['https:', 'http:'].includes(u.protocol) && !u.username && !u.password ? u.href : null;
  } catch {
    return null;
  }
}
export function embedUrl(raw) {
  const safe = webUrl(raw);
  if (!safe) return null;
  const url = new URL(safe),
    host = url.hostname.replace(/^(www|m)\./, ''),
    parts = url.pathname.split('/').filter(Boolean);
  const id =
    host === 'youtu.be'
      ? parts[0]
      : ['youtube.com', 'youtube-nocookie.com'].includes(host)
        ? url.searchParams.get('v') || (['embed', 'shorts', 'live'].includes(parts[0]) ? parts[1] : null)
        : null;
  if (id && /^[\w-]{11}$/.test(id)) return 'https://www.youtube-nocookie.com/embed/' + id;
  const last = parts.at(-1);
  if (['vimeo.com', 'player.vimeo.com'].includes(host) && /^\d+$/.test(last))
    return 'https://player.vimeo.com/video/' + last;
  if (host === 'tiktok.com' && parts.includes('video') && /^\d+$/.test(last))
    return 'https://www.tiktok.com/embed/v2/' + last;
  return null;
}
