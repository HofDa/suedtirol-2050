// The submission reference is public. It distinguishes a revision from a
// previously published world for the same class. Never send answers here.
export const validRevision = value => typeof value === 'string' && /^[a-f0-9]{16}$/.test(value);
export const validClass = id => typeof id === 'string' && /^[a-z0-9]{4,20}$/.test(id);

export async function publicationStatus({id, revision}, request = fetch) {
  if (!validClass(id) || !validRevision(revision)) return 'offline';
  try {
    const get = path => request(path, {cache: 'no-store', signal: AbortSignal.timeout(15000)});
    const response = await get(`welten/${id}.json`);
    if (response.status === 404) return 'waiting';
    if (!response.ok) return 'offline';
    const world = await response.json();
    if (!world?.plan?.title) return 'offline';
    if (world.revision !== revision) return 'waiting';
    if (world.siteUrl) {
      if (world.siteUrl !== `welten/${id}-karte.json`) return 'offline';
      const map = await get(world.siteUrl);
      if (!map.ok || !(await map.json())?.buildings) return 'offline';
    }
    return 'ready';
  } catch { return 'offline'; }
}
