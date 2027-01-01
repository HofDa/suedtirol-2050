import {test} from 'node:test';
import assert from 'node:assert/strict';
import {mkdtemp, rm, readFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {execFileSync, spawn} from 'node:child_process';
import {once} from 'node:events';
import {request} from 'node:https';
import {setTimeout as delay} from 'node:timers/promises';
import {classroomLan, acceptsRequest, dailyBudget} from './classroom-policy.mjs';

test('local HTTP is separate from the optional TLS listener', () => {
  assert.equal(classroomLan({}), null);
  assert.throws(() => classroomLan({ZK_LAN_HOST:'192.0.2.1'}), /ZK_TLS_CERT/);
  assert.throws(() => classroomLan({ZK_LAN_HOST:'0.0.0.0', ZK_TLS_KEY:'key', ZK_TLS_CERT:'cert'}), /IPv4/);
  const hosts = ['localhost:8790','127.0.0.1:8790'];
  const req = headers => acceptsRequest({method:'POST',socket:{},headers:{host:hosts[0],'content-type':'application/json',...headers}},hosts);
  assert.ok(req({origin:'http://localhost:8790'}));
  assert.ok(!req({origin:'https://example.test'}));
  assert.ok(!req({host:'example.test:8790'}));
  assert.ok(!req({'content-type':'text/plain'}));
});

test('server-wide paid request limit defaults to zero and survives concurrent reservations and restarts', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'zk-budget-'));
  t.after(() => rm(dir,{recursive:true,force:true}));
  assert.equal(await dailyBudget(dir).reserve(), false);
  assert.throws(() => dailyBudget(dir,'1.2'), /ZK_AI_DAILY_LIMIT/);
  const budget = dailyBudget(dir,'2');
  const claims = await Promise.all(Array.from({length:6}, () => budget.reserve()));
  assert.equal(claims.filter(Boolean).length,2);
  assert.equal(await dailyBudget(dir,'2').remaining(),0);
  assert.equal(await dailyBudget(dir,'2').reserve(),false);
});

// Only synthetic answers and credentials. Replace the SDK's HTTP transport
// before import, with a second safeguard of a loopback-only SDK base address.
async function classroom(t, vars = {}, preload = '') {
  const dir = await mkdtemp(join(tmpdir(), 'zk-integration-'));
  const PORT = 40000 + Math.floor(Math.random() * 10000);
  const script = `
    import {appendFileSync} from 'node:fs';
    globalThis.fetch = async (_, options) => {
      appendFileSync(process.env.HOME + '/requests', options.body+'\\n');
      return Response.json({type:'error',error:{type:'api_error',message:'test'}},{status:500});
    };
    ${preload}
  `;
  const child = spawn(process.execPath,['--import','data:text/javascript,'+encodeURIComponent(script),'server.mjs'], {
    cwd:new URL('../',import.meta.url), stdio:['ignore','pipe','pipe'],
    env:{HOME:dir, PATH:process.env.PATH, PORT, ZK_STORE:dir, ANTHROPIC_API_KEY:'synthetic', ANTHROPIC_BASE_URL:'http://127.0.0.1:1', ...vars},
  });
  const errors = [];
  child.stderr.on('data', chunk => errors.push(chunk.toString()));
  t.after(async () => {
    if (child.exitCode == null && child.kill()) await once(child, 'close');
    await rm(dir,{recursive:true,force:true});
  });
  const call = async (path, key, body) => {
    const response = await fetch(`http://127.0.0.1:${PORT}/api/${path}`, {
      method: body ? 'POST' : 'GET', headers:{'content-type':'application/json', ...(key ? {'x-teacher-key':key} : {})},
      body:body && JSON.stringify(body),
    });
    return {status:response.status, ...await response.json()};
  };
  for (let i=0; ; i++) {
    if (child.exitCode != null || i > 100) throw Error('Classroom startup failed. '+errors.join(''));
    try { await call('health'); break; } catch { await delay(80); }
  }
  return {dir, PORT, call};
}

test('paid generation stays off even if credentials are configured', async t => {
  const {call} = await classroom(t);
  const {code,key} = await call('classes',null,{place:{name:'Example'}});
  assert.equal((await call('health')).claude,false);
  assert.equal((await call('classes/'+code+'/generate',key,{})).status,503);
});

test('only the exact approved brief can be submitted once, with a shared budget across classes', async t => {
  const {dir,call} = await classroom(t, {ZK_AI_DAILY_LIMIT:'1'});
  async function example() {
    const {code,key} = await call('classes',null,{place:{name:'Example',school:'Private label'}});
    const route = 'classes/'+code+'/';
    const answer = love => call(route+'answers',null,{cid:'first',nick:'Fox 1',answers:{love}});
    await answer('Our stream');
    return {answer, brief:() => call(route+'brief',key), send:review => call(route+'generate',key,{approved:true,review})};
  }
  const a = await example(), b = await example();
  const old = await a.brief(), second = await b.brief();
  assert.equal(old.remaining,1);
  assert.equal((await a.send()).status,409);
  await a.answer('Teacher@example.org');
  assert.equal((await a.brief()).status,400);
  await a.answer('Our trees');
  assert.equal((await a.send(old.review)).status,409);
  const current = await a.brief();
  assert.ok(current.text.includes('Our trees') && !current.text.includes('Private label'));
  assert.equal((await a.send(current.review)).status,202);
  assert.equal((await a.send(current.review)).status,409);
  assert.equal((await b.send(second.review)).status,429);
  assert.equal((await b.brief()).status,429);
  const attempts = (await readFile(join(dir,'requests'),'utf8')).trim().split('\n');
  assert.equal(attempts.length,1);
  const sent = JSON.parse(attempts[0]);
  assert.equal(current.text, [sent.model,sent.messages[0].content,sent.system,JSON.stringify(sent.output_config.format.schema)].join('\n\n'));
});

test('tablets can submit answers over trusted HTTPS but cannot create classes or use paid AI', async t => {
  const dir = await mkdtemp(join(tmpdir(), 'zk-cert-'));
  t.after(() => rm(dir,{recursive:true,force:true}));
  const keyFile = join(dir,'key.pem'), cert = join(dir,'cert.pem');
  // Model a second interface without binding any actual network device.
  const host = '127.0.0.2';
  try {
    execFileSync('openssl',['req','-x509','-newkey','rsa:2048','-nodes','-days','1','-subj','/CN=Test',
      '-addext','subjectAltName=IP:'+host,'-keyout',keyFile,'-out',cert], {stdio:'ignore'});
  } catch (e) { if (e.code==='ENOENT') return t.skip('OpenSSL unavailable'); throw e; }
  const {call, PORT} = await classroom(t,{ZK_LAN_HOST:host,ZK_TLS_CERT:cert,ZK_TLS_KEY:keyFile,ZK_AI_DAILY_LIMIT:'1'},`
    import os from 'node:os';
    import {syncBuiltinESMExports} from 'node:module';
    os.networkInterfaces = () => ({classroom:[{address:'${host}',internal:false}]});
    syncBuiltinESMExports();
  `);
  const ca = await readFile(cert);
  const tablet = (route, key, body) => new Promise((resolve,reject) => {
    const req = request({hostname:host,port:PORT,path:'/api/'+route,ca,method:body?'POST':'GET',
      headers:{'content-type':'application/json',...(key?{'x-teacher-key':key}:{})}}, res => {
      res.resume();
      resolve(res.statusCode);
    });
    req.on('error',reject);
    req.end(body && JSON.stringify(body));
  });
  assert.deepEqual((await call('health')).lan,[`https://${host}:${PORT}/`]);
  assert.equal(await tablet('classes',null,{}),403);
  const {code,key} = await call('classes',null,{place:{name:'Example'}});
  assert.equal(await tablet('classes/'+code+'/answers',null,{nick:'Fox 1',answers:{love:'Our park'}}),201);
  assert.equal(await tablet('classes/'+code+'/brief',key),403);
  assert.equal(await tablet('classes/'+code+'/generate',key,{}),403);
});
