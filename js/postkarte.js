import {qrMatrix} from './qr.js';

export const photoWidth = 1720, photoHeight = 925;

// Match the centre crop of the live camera without stretching the image.
export function postcardFov(fov, aspect, picture = photoWidth / photoHeight) {
  const scale = Math.min(1, aspect / picture);
  return 360 / Math.PI * Math.atan(Math.tan(fov * Math.PI / 360) * scale);
}

// A shared link must never inherit search parameters or a private plan hash.
export function postcardLink({klasse, demo, edited}, base) {
  if (edited) return '';
  const url = new URL('welt.html', base);
  if (/^[a-z0-9]{4,20}$/.test(klasse || '')) url.searchParams.set('klasse', klasse);
  else if (demo) {
    url.searchParams.set('ort', demo);
    url.searchParams.set('zukunft', '1');
  } else return '';
  return url.href;
}

const ink = '#103f43', orange = '#c44726', paper = '#fff9e9';
const font = (size, weight = 500) => weight + ' ' + size + 'px "Atkinson Next", sans-serif';
function label(g, str, x, y, size, max, color = ink, weight = 700) {
  g.fillStyle = color;
  g.font = font(size, weight);
  g.fillText(str, x, y, max);
}

function stamp(g) {
  g.save();
  g.translate(1450, 68);
  g.fillStyle = ink;
  g.fillRect(0, 0, 260, 298);
  g.fillStyle = paper;
  for (let i = 0; i <= 300; i += 20) {
    for (const [x,y] of [[0,i],[260,i],...(i <= 260 ? [[i,0],[i,298]] : [])]) {
      g.beginPath(); g.arc(x, y, 5, 0, Math.PI * 2); g.fill();
    }
  }
  g.fillStyle = '#fca765';
  g.beginPath(); g.arc(170, 101, 57, 0, Math.PI * 2); g.fill();
  g.fillStyle = '#88d5bc';
  g.fill(new Path2D('M18 194L84 77L122 146L143 118L242 214H18Z'));
  g.fillStyle = paper;
  g.fill(new Path2D('M18 207L77 164L104 183L186 101L242 172V219H18Z'));
  label(g, '2050', 24, 276, 60, 200, paper);
  g.restore();
}

function code(g, matrix) {
  const size = Math.floor(340 / (matrix.length + 8)), w = (matrix.length + 8) * size;
  const x = Math.round(1390 - w / 2), y = 677;
  g.fillStyle = 'white'; g.fillRect(x, y, w, w);
  g.fillStyle = ink;
  matrix.forEach((row, i) => row.forEach((cell, j) => {
    if (cell) g.fillRect(x + (j + 4) * size, y + (i + 4) * size, size, size);
  }));
}

export function linesFor(text, fits) {
  const rows = [];
  for (const paragraph of text.split('\n')) {
    let line = '';
    for (const word of paragraph.trim().split(/\s+/)) {
      if (line && !fits(line + ' ' + word)) { rows.push(line); line = ''; }
      if (line) line += ' ';
      for (const letter of word) {
        if (line && !fits(line + letter)) { rows.push(line); line = ''; }
        line += letter;
      }
    }
    rows.push(line);
  }
  return rows;
}

// Two 150 × 100 mm faces. Print on one sheet and fold at the dashed line.
function front(g, src, town, greeting) {
  g.fillStyle = paper; g.fillRect(0, 0, 1800, 1200);
  g.drawImage(src, 40, 40, photoWidth, photoHeight);
  label(g, greeting + ' ' + town, 56, 1100, 99, 1230);
  label(g, '2050', 1330, 1135, 181, 420, orange, 800);
  label(g, '© OpenStreetMap · Land Südtirol / Provincia autonoma di Bolzano', 61, 1160, 28, 1210, ink, 400);
}

function back(g, {town, to, from, message, matrix, scan, date}) {
  g.save(); g.translate(0, 1200);
  g.fillStyle = paper; g.fillRect(0, 0, 1800, 1200);
  g.strokeStyle = '#66817c'; g.lineWidth = 3;
  g.setLineDash([12,10]); g.stroke(new Path2D('M0 0H1800')); g.setLineDash([]);
  g.stroke(new Path2D('M1030 76V1120M1100 585H1720'));
  stamp(g);
  label(g, town + ' · ' + date, 80, 146, 54, 885, orange);
  let address, addressSize = 52;
  do {
    g.font = font(addressSize, 700);
    address = linesFor(to, line => g.measureText(line).width <= 610);
    if (address.length * addressSize * 1.15 <= 188) break;
    addressSize -= 2;
  } while (addressSize > 22);
  address.forEach((line,i) => label(g, line, 1100, 550 - (address.length - i - 1) * addressSize * 1.15, addressSize, 610));
  let rows, size = 51;
  do {
    g.font = font(size, 400);
    rows = linesFor(message, line => g.measureText(line).width <= 870);
    if (rows.length * size * 1.24 <= 770) break;
    size -= 2;
  } while (size >= 33);
  const fits = size >= 33;
  if (fits) rows.forEach((row,i) => label(g, row, 80, 259 + i * size * 1.24, size, 870, ink, 400));
  label(g, from, 80, 1092, 55, 870);
  if (matrix) {
    code(g, matrix);
    g.textAlign = 'center'; label(g, scan, 1390, 1090, 35, 620);
  }
  g.restore();
  return fits;
}

export function compose(src, {town, url, lang, greeting}) {
  const tr = (de,it,en) => ({de,it,en})[lang] || en;
  const title = tr('Post aus 2050','Posta dal 2050','Post from 2050');
  const matrix = url ? qrMatrix(url) : null;
  const dialog = document.createElement('dialog');
  dialog.className = 'postcard'; dialog.setAttribute('aria-labelledby','postTitle');
  dialog.innerHTML = `
    <header><h2 id="postTitle">${title}</h2><button class="btn ghost" type="button" aria-label="${tr('Schließen','Chiudi','Close')}">×</button></header>
    <div class="postbody">
      <canvas width="1800" height="2400" aria-label="${tr('Vorschau','Anteprima','Preview')}"></canvas>
      <form>
        <label>${tr('An','A','To')}<input class="t" name="recipient" list="addresses" maxlength="64" required></label>
        <datalist id="addresses"></datalist>
        <label>${tr('Was ist heute anders als früher?','Cosa è cambiato rispetto al passato?','What is different in 2050?')}<textarea class="t" rows="5" name="message" maxlength="420" required></textarea></label>
        <label>${tr('Klasse oder Schule','Classe o scuola','Class or school')}<input class="t" name="sender" maxlength="68"></label>
        <p class="err" role="alert" hidden>${tr('Bitte kürze die Nachricht oder entferne Leerzeilen.','Accorcia il testo o elimina le righe vuote.','Shorten the message or remove blank lines.')}</p>
        <p class="muted small">${matrix ? tr('Der QR-Code öffnet die öffentliche Welt.','Il codice QR apre il mondo pubblico.','The QR code opens the public world.') : tr('Ohne QR-Code für diesen Entwurf.','Questa bozza non ha un codice QR.','This draft has no QR code.')}</p>
        <label class="row"><input type="checkbox" required> ${tr('Die Lehrperson hat Bild und Text geprüft. Keine privaten Angaben.','L’insegnante ha controllato immagine e testo. Nessun dato privato.','A teacher has checked the picture and message for private details.')}</label>
        <div class="row"><button class="btn" value="png">PNG</button>
        <button class="btn sec" value="print">${tr('Drucken / PDF','Stampa / PDF','Print / PDF')}</button>
        <button class="btn sec" value="share" hidden>${tr('Teilen','Condividi','Share')}</button></div>
        <p class="muted small">${tr('PNG an eine E-Mail anhängen oder ausdrucken und an der Linie falten.','Allega il PNG a un’e-mail oppure stampa e piega lungo la linea.','Attach the PNG to an email or print and fold along the line.')}</p>
        <p role="status"></p>
      </form>
    </div>`;
  document.body.append(dialog);
  const find = sel => dialog.querySelector(sel);
  const cv = find('canvas'), g = cv.getContext('2d'), form = find('form');
  const {recipient, sender, message} = form.elements;
  const addresses = [tr('An unsere Partnerschule','Alla scuola partner','To our partner school'), tr('An das Bürgermeisteramt','Al sindaco o alla sindaca','To the mayor'), tr('An den Südtiroler Landtag','Al Consiglio della Provincia autonoma di Bolzano','To the South Tyrolean Parliament')];
  for (const address of addresses) find('datalist').append(new Option(address, address));
  recipient.placeholder = addresses[0];
  message.placeholder = tr('Heute auf dem Schulweg …','Oggi, andando a scuola…','On my way to school today…');
  const date = new Intl.DateTimeFormat(lang, {dateStyle:'long'}).format(new Date(2050, 5, 15));
  front(g, src, town, greeting);
  const approved = find('[type=checkbox]'), error = find('[role=alert]'), status = find('[role=status]');
  function paint() {
    approved.checked = false;
    status.textContent = '';
    error.hidden = back(g, {town, to:recipient.value, from:sender.value, message:message.value, matrix, date, scan:tr('Unsere Welt entdecken','Esplora il nostro mondo','Explore our world')});
    for (const button of form.querySelectorAll('button')) button.disabled = !error.hidden || !message.value.trim() || !recipient.value.trim();
  }
  form.oninput = e => { if (e.target !== approved) paint(); };
  paint();
  const filename = '2050-' + town.replace(/[^\p{L}\p{N}]+/gu,'-') + '.png';
  if (navigator.canShare?.({files:[new File([''],filename,{type:'image/png'})]})) find('[value=share]').hidden = false;
  form.onsubmit = async e => {
    e.preventDefault();
    const action = e.submitter?.value;
    if (!approved.checked || !error.hidden || !message.value.trim() || !recipient.value.trim()) return;
    if (action === 'print') { window.print(); return; }
    try {
      const blob = await new Promise(resolve => cv.toBlob(resolve));
      if (!blob) throw Error();
      if (action === 'share') {
        await navigator.share({title, files:[new File([blob],filename,{type:'image/png'})]});
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = filename; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      }
    } catch (err) {
      if (err.name !== 'AbortError') status.textContent = tr('Bitte mit PDF versuchen.','Prova con il PDF.','Try saving as PDF instead.');
    }
  };
  dialog.onkeydown = e => e.stopPropagation();
  find('header button').onclick = () => dialog.close();
  dialog.onclose = () => dialog.remove();
  dialog.showModal();
}
