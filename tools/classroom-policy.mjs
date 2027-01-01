// The instructor runs the browser on this single-user computer. A separate
// TLS listener is optional and is never the operator, even for local callers.
import {isIPv4} from 'node:net';
import {networkInterfaces} from 'node:os';
import {mkdir, readdir, writeFile} from 'node:fs/promises';
import {join} from 'node:path';

export function classroomLan(env = process.env) {
  const {ZK_LAN_HOST: host, ZK_TLS_KEY: key, ZK_TLS_CERT: cert} = env;
  if (!host) return null;
  if (!key || !cert) throw Error('ZK_LAN_HOST requires ZK_TLS_CERT and ZK_TLS_KEY.');
  if (!isIPv4(host) || !Object.values(networkInterfaces()).flat().some(i => !i.internal && i.address === host))
    throw Error('ZK_LAN_HOST must be an IPv4 address of the classroom network interface.');
  return {host, key, cert};
}

export function acceptsRequest(req, hosts) {
  const {host, origin} = req.headers;
  if (!hosts.includes(host)) return false;
  const protocol = req.socket.encrypted ? 'https:' : 'http:';
  if (origin && origin !== new URL(protocol + '//' + host).origin) return false;
  if (req.headers['sec-fetch-site'] === 'cross-site' && !['GET','HEAD'].includes(req.method)) return false;
  // Browser clients already send JSON. Do not accept cross-origin form posts.
  return !['POST', 'PUT', 'PATCH'].includes(req.method) || /^application\/json(?:\s*;|$)/i.test(req.headers['content-type'] || '');
}

// One exclusive, empty receipt per paid attempt. No personal data in the
// receipts. A failed request still consumes its slot, including on restart.
export function dailyBudget(store, value = '0') {
  const limit = Number(value);
  if (!Number.isSafeInteger(limit) || limit < 0) throw Error('ZK_AI_DAILY_LIMIT must be a non-negative integer.');
  const folder = join(store, '.ai-usage');
  const today = () => new Date().toISOString().slice(0, 10);
  async function used(day) {
    try { return (await readdir(folder)).filter(f => f.startsWith(day + '-')).length; }
    catch (e) { if (e.code !== 'ENOENT') throw e; return 0; }
  }
  return {
    limit,
    async remaining() { return Math.max(0, limit - await used(today())); },
    async reserve() {
      if (!limit) return false;
      await mkdir(folder, {recursive: true, mode: 0o700});
      const day = today();
      for (let i = await used(day); i < limit; i++) {
        try {
          await writeFile(join(folder, day + '-' + i), '', {mode: 0o600, flag:'wx'});
          return true;
        } catch (e) { if (e.code !== 'EEXIST') throw e; }
      }
      return false;
    },
  };
}
