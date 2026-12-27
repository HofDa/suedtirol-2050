// QR codes on the screen and in front of the camera: how a class, answers and
// worlds get from one device to another without any server.
import {t} from './texts.js';
import {qrSvg} from './qr.js';
import {Collector, toFrames} from './teilen.js';

const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));

// Shows a text as one code, or as several in turn. Returns a function that stops it.
export function film(el, kind, data, {size = 260, chunk = 300} = {}) {
  const codes = toFrames(kind, data, chunk).map(f => qrSvg(f, size)); let i = 0;
  const show = () => { el.innerHTML = `${codes[i]}${codes.length > 1 ? `<span class="dots" aria-hidden="true">${codes.map((_, k) => `<i class="${k === i ? 'on' : ''}"></i>`).join('')}</span>` : ''}`; i = (i + 1) % codes.length; };
  show(); if (codes.length < 2) return () => {};
  const timer = setInterval(() => { if (!el.isConnected) clearInterval(timer); else show(); }, 520);
  return () => clearInterval(timer);
}

// Something that finds a QR code in a video picture: the browser itself where it can, otherwise jsQR.
async function reader() {
  try {
    if ('BarcodeDetector' in window && (await BarcodeDetector.getSupportedFormats()).includes('qr_code')) {
      const d = new BarcodeDetector({formats: ['qr_code']}); return async v => (await d.detect(v)).map(c => c.rawValue);
    }
  } catch { /* use our own */ }
  const {default: jsQR} = await import('../vendor/jsqr.js'), cv = document.createElement('canvas'), g = cv.getContext('2d', {willReadFrequently: true});
  return async v => {
    const side = Math.min(v.videoWidth, v.videoHeight), n = Math.min(side, 720); if (!n) return [];
    cv.width = cv.height = n; g.drawImage(v, (v.videoWidth - side) / 2, (v.videoHeight - side) / 2, side, side, 0, 0, n, n);
    const hit = jsQR(g.getImageData(0, 0, n, n).data, n, n, {inversionAttempts: 'dontInvert'}); return hit ? [hit.data] : [];
  };
}

// Opens the camera. `onData(kind, data)` gets every complete text and returns
// what to say about it ({ok, text}), or true when the window can close.
export async function scan({title, help, onData}) {
  const box = document.createElement('dialog'); box.className = 'scan'; document.body.append(box);
  box.innerHTML = `<h2>${esc(title)}</h2><p>${esc(help)}</p><div class="cam"><video playsinline muted></video><i></i><p class="wait"><span class="spinner"></span></p></div>
    <p class="said" role="status"></p><ul class="got"></ul><div class="nav"><button type="button" class="btn ghost" id="flip" hidden>🔄 ${esc(t('sOther'))}</button><span class="grow"></span><button type="button" class="btn big" id="end">${esc(t('kPinClose'))}</button></div>`;
  const video = box.querySelector('video'), said = box.querySelector('.said'), rows = new Collector(), before = new Set();
  let stream = null, open = true, cams = [], cam = -1;
  const stop = () => { stream?.getTracks().forEach(x => x.stop()); stream = null; };
  const start = async deviceId => {
    stop();
    const got = await navigator.mediaDevices.getUserMedia({audio: false, video: {width: {ideal: 1280}, height: {ideal: 720}, ...(deviceId ? {deviceId: {exact: deviceId}} : {facingMode: 'environment'})}});
    if (!open) { got.getTracks().forEach(x => x.stop()); return; }
    stream = got; video.srcObject = got; await video.play();
    video.classList.toggle('mirror', got.getVideoTracks()[0].getSettings().facingMode !== 'environment');
    box.querySelector('.wait').hidden = true;
  };
  const closed = new Promise(res => box.addEventListener('close', () => { open = false; stop(); box.remove(); res(); }, {once: true}));
  box.querySelector('#end').onclick = () => box.close();
  box.showModal();
  try {
    if (!navigator.mediaDevices?.getUserMedia) throw new Error('no camera');
    const [read] = await Promise.all([reader(), start()]);
    cams = (await navigator.mediaDevices.enumerateDevices()).filter(d => d.kind === 'videoinput');
    const flip = box.querySelector('#flip'); flip.hidden = cams.length < 2;
    flip.onclick = () => { const now = stream?.getVideoTracks()[0]?.getSettings().deviceId; cam = (cams.findIndex(c => c.deviceId === now) + 1) % cams.length; start(cams[cam].deviceId).catch(() => start()); };
    (async () => {
      while (open) {
        const texts = video.readyState >= 2 ? await read(video).catch(() => []) : [];
        for (const text of open ? texts : []) {
          const r = rows.add(text);
          if (r?.again) continue;
          if (!r) said.textContent = t('sForeign');
          else if (!r.data) { said.textContent = t('sPart', {n: r.have, m: r.of}); }
          else if (!before.has(r.data)) {
            before.add(r.data);
            const a = await onData(r.kind, r.data).catch(e => ({ok: false, text: e.message}));
            navigator.vibrate?.(60);
            if (a === true) { box.close(); break; }
            said.innerHTML = `<span class="${a.ok ? 'ok' : 'err'}">${esc(a.text)}</span>`;
            if (a.ok) { box.querySelector('.cam').animate?.([{outline: '6px solid #3d8f62'}, {outline: '6px solid transparent'}], 900); box.querySelector('.got').insertAdjacentHTML('afterbegin', `<li>✓ ${esc(a.name || a.text)}</li>`); }
          }
        }
        await new Promise(r => setTimeout(r, 70));
      }
    })();
  } catch (e) {
    console.warn(e); box.querySelector('.cam').hidden = true;
    said.innerHTML = `<span class="err">${esc(t(e.name === 'NotAllowedError' ? 'sDenied' : 'sNoCam'))}</span>`;
  }
  return closed;
}
