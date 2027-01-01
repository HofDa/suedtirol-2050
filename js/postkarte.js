import {qrMatrix} from './qr.js';
import {MAX, cardHref, signature, outgoingCard} from './post.js';
import {cardText} from './inhalt.js';

export const photoWidth = 1720, photoHeight = 925;

// Match the centre crop of the live camera without stretching the image.
export function postcardFov(fov, aspect, picture = photoWidth / photoHeight) {
  const scale = Math.min(1, aspect / picture);
  return 360 / Math.PI * Math.atan(Math.tan(fov * Math.PI / 360) * scale);
}

// A shared link must never inherit search parameters or a private plan hash.
export function postcardLink({klasse, demo, edited, view}, base) {
  if (edited) return '';
  if (!/^[a-z0-9]{4,20}$/.test(klasse || '')) klasse = null;
  return klasse || demo ? cardHref({klasse, demo, view}, base) : '';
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

const words = lang => {
  const tr = (de, it, en) => ({de, it, en})[lang] || en;
  return {tr, title: tr('Post aus 2050', 'Posta dal 2050', 'Post from 2050'), scan: visit => visit ? tr('Diese Welt entdecken', 'Esplora questo mondo', 'Explore this world') : tr('Unsere Welt entdecken', 'Esplora il nostro mondo', 'Explore our world'),
    greeting: visit => visit ? tr('Zu Besuch in', 'In visita a', 'Visiting') : tr('Grüße aus', 'Saluti da', 'Greetings from'),
    date: new Intl.DateTimeFormat(lang, {dateStyle: 'long'}).format(new Date(2050, 5, 15))};
};
const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;'}[c]));
function open(title, tr, body, done) {
  const dialog = document.createElement('dialog');
  dialog.className = 'postcard'; dialog.setAttribute('aria-labelledby', 'postTitle');
  dialog.innerHTML = `
    <header><h2 id="postTitle">${esc(title)}</h2><button class="btn ghost" type="button" aria-label="${tr('Schließen', 'Chiudi', 'Close')}">×</button></header>
    <div class="postbody">${body}</div>`;
  document.body.append(dialog);
  dialog.onkeydown = e => e.stopPropagation();
  dialog.querySelector('header button').onclick = () => dialog.close();
  dialog.onclose = () => { dialog.remove(); done?.(); };
  return dialog;
}
const quote = (card, tr, heading) => `<details class="earlier"><summary>${esc(heading)}</summary><p lang="${card.lang}">${esc(card.message)}</p><p>${esc(signature(card))}</p></details>`;

// Read a card that came with the link. `src` is its picture, drawn again here.
export function received(src, card, {lang, url, onClose}) {
  const {tr} = words(lang), theirs = words(card.lang), from = signature(card);
  const dialog = open(tr('Post aus 2050', 'Posta dal 2050', 'Post from 2050'), tr, `
      <div class="pic"><canvas width="1800" height="2400" role="img" aria-label="${esc(theirs.greeting(card.visit) + ' ' + card.town)}"></canvas></div>
      <div class="letter">
        ${card.to ? `<p class="muted">${tr('An', 'A', 'To')}: ${esc(card.to)}</p>` : ''}
        <p class="message" lang="${card.lang}">${esc(card.message)}</p>
        <p><b>${esc(from)}</b><br>${esc(theirs.date)}</p>
        ${card.re ? quote(card.re, tr, tr('Die Karte davor', 'La cartolina precedente', 'The card before')) : ''}
        <p class="note">${tr('Schaut euch in dieser Welt um. Zum Antworten sucht ihr eine Stelle für euer Bild und drückt oben auf «Antworten».', 'Esplorate questo mondo. Per rispondere, cercate un punto per la vostra immagine e premete «Rispondi» in alto.', 'Look around this world. To answer, find a spot for your picture and press “Answer” at the top.')}</p>
        <div class="row"><button class="btn" type="button" value="look">${tr('Welt ansehen', 'Esplora il mondo', 'Explore the world')}</button>
        <button class="btn sec" type="button" value="print">${tr('Karte drucken', 'Stampa la cartolina', 'Print the card')}</button></div>
        <p class="muted small">${tr('Der Text kommt aus dem Link. Das Projektteam hat ihn nicht geprüft.', 'Il testo arriva dal link. Il team del progetto non lo ha controllato.', 'The text comes from the link. The project team has not checked it.')}</p>
      </div>`, onClose);
  const g = dialog.querySelector('canvas').getContext('2d');
  front(g, src, card.town, theirs.greeting(card.visit));
  back(g, {town: card.town, to: card.to, from: card.from, message: card.message, matrix: url ? qrMatrix(url) : null, date: theirs.date, scan: theirs.scan(card.visit)});
  dialog.querySelector('[value=look]').onclick = () => dialog.close();
  dialog.querySelector('[value=print]').onclick = () => window.print();
  dialog.showModal();
  dialog.querySelector('[value=look]').focus({preventScroll: true}); dialog.scrollTop = 0;
}

// Write a card. `link(card)` gives the address that carries it, `whole` says
// that this address holds a complete class model, `reply` is the card answered.
export function compose(src, {town, url, lang, link, whole, reply, visit, onSent, preview, moved, remember}) {
  const {tr, title, scan, date, greeting} = words(lang);
  const matrix = url ? qrMatrix(url) : null;
  const dialog = open(reply ? tr('Antwort an ', 'Risposta a ', 'Answer to ') + signature(reply) : title, tr, `
      <div><canvas width="1800" height="2400" aria-label="${tr('Vorschau','Anteprima','Preview')}"></canvas>
        ${visit ? `<p class="note"><button type="button" class="btn sec small" data-remember>${tr('Für eine Antwort aus eurer Welt 30 Tage hier speichern', 'Salva qui per 30 giorni per rispondere dal vostro mondo', 'Save here for 30 days to answer from your own world')}</button></p>` : ''}</div>
      <form>
        ${reply ? quote(reply, tr, tr('Karte lesen', 'Leggi la cartolina', 'Read the card')) : ''}
        <label>${tr('An','A','To')}<input class="t" name="recipient" list="addresses" maxlength="${MAX.to}" required></label>
        <datalist id="addresses"></datalist>
        <label>${visit ? tr('Was gefällt euch hier? Was wollt ihr wissen?', 'Che cosa vi piace qui? Che cosa volete sapere?', 'What do you like here? What do you want to know?') : tr('Was ist heute anders als früher?','Cosa è cambiato rispetto al passato?','What is different in 2050?')}<textarea class="t" rows="5" name="message" maxlength="${MAX.message}" required></textarea></label>
        <label>${tr('Klasse oder Schule','Classe o scuola','Class or school')}<input class="t" name="sender" maxlength="${MAX.from}"></label>
        <p class="err" role="alert" hidden>${tr('Bitte kürze die Nachricht oder entferne Leerzeilen.','Accorcia il testo o elimina le righe vuote.','Shorten the message or remove blank lines.')}</p>
        <p class="muted small">${matrix ? tr('Der QR-Code öffnet die öffentliche Welt.','Il codice QR apre il mondo pubblico.','The QR code opens the public world.') : tr('Ohne QR-Code für diesen Entwurf.','Questa bozza non ha un codice QR.','This draft has no QR code.')}</p>
        <p class="muted small">${tr('Nur die Karte verschicken? Speichert das PNG.', 'Per inviare solo la cartolina, salvate il PNG.', 'To send just the card, save the PNG.')} ${tr('Den Ausdruck faltet ihr an der Linie.', 'Piegate la stampa lungo la linea.', 'Fold the printout along the line.')}</p>
        <fieldset class="post-options">
          <legend>${tr('Was steht im Link?', 'Cosa contiene il link?', 'What’s in the link?')}</legend>
          <p class="small">${tr('Alle mit dem Link sehen die Karte und die Welt.', 'Chi ha il link vede la cartolina e il mondo.', 'Anyone with the link can see the card and the world.')}</p>
          ${moved ? `<p class="note">${tr('Der Link öffnet die Ortsmitte. Das Bild kann abweichen.', 'Il link apre il centro del paese. La foto può cambiare.', 'The link opens the town centre. The picture may differ.')}</p>` : ''}
          ${whole ? `<label class="row"><input type="checkbox" name="world">${tr('Die ganze unveröffentlichte Welt mit Texten und Tiernamen im Link teilen', 'Condividi nel link tutto il mondo non pubblicato con testi e nomi di animali', 'Include the entire unpublished world, with text and nicknames')}</label>` : ''}
          ${reply ? `<label class="row"><input type="checkbox" name="previous">${tr('Vorherige Karte mitschicken', 'Includi la cartolina precedente', 'Include the previous card')}</label>` : ''}
          ${preview.ideas ? `<label class="row"><input type="checkbox" name="ideas">${tr('Lokale Ergänzungen einschließen', 'Includi le aggiunte locali', 'Include local additions')} (${preview.ideas.length})</label>` : ''}
          <details><summary>${tr('Inhalt prüfen','Controlla il contenuto','Review contents')}</summary><pre tabindex="0"></pre></details>
        </fieldset>
        <label class="row"><input name="approved" type="checkbox" required> ${tr('Die Lehrperson hat Bild, Text und geteilte Inhalte geprüft. Keine privaten Angaben.', 'Il docente ha controllato immagine, testo e contenuti condivisi. Nessun dato privato.', 'A teacher has checked the picture, text and shared contents for private details.')}</label>
        <div class="row"><button class="btn" value="png">PNG</button>
        <button class="btn sec" value="print">${tr('Drucken / PDF','Stampa / PDF','Print / PDF')}</button>
        <button class="btn sec" value="share" hidden>${tr('Teilen','Condividi','Share')}</button></div>
        <div class="row"><button class="btn sec" value="copy">${tr('Link kopieren', 'Copia il link', 'Copy link')}</button>
        <button class="btn sec" value="mail">${tr('E-Mail vorbereiten', 'Prepara un’e-mail', 'Prepare email')}</button></div>
        <p role="status"></p>
      </form>`);
  const find = sel => dialog.querySelector(sel);
  const cv = find('canvas'), g = cv.getContext('2d'), form = find('form');
  const {recipient, sender, message} = form.elements;
  const addresses = [tr('An unsere Partnerschule','Alla scuola partner','To our partner school'), tr('An das Bürgermeisteramt','Al sindaco o alla sindaca','To the mayor'), tr('An den Südtiroler Landtag','Al Consiglio della Provincia autonoma di Bolzano','To the South Tyrolean Parliament')];
  for (const address of addresses) find('datalist').append(new Option(address, address));
  recipient.placeholder = addresses[0];
  if (reply) recipient.value = signature(reply).slice(0, MAX.to);
  message.placeholder = visit ? tr('Bei euch gefällt uns …', 'Da voi ci piace…', 'In your world we like …') : tr('Heute auf dem Schulweg …','Oggi, andando a scuola…','On my way to school today…');
  if (visit) sender.placeholder = tr('Klasse 2A, Brixen', 'Classe 2A, Bressanone', 'Class 2A, Bressanone');
  front(g, src, town, greeting(visit));
  let address = null; // the finished link, made as soon as the card is approved
  const approved = form.elements.approved, error = find('[role=alert]'), status = find('[role=status]');
  if (visit) find('[data-remember]').onclick = e => {
    const saved = remember();
    e.currentTarget.textContent = saved ? tr('Gespeichert. Öffnet jetzt eure Welt.', 'Salvata. Ora aprite il vostro mondo.', 'Saved. Now open your own world.') : tr('Speichern fehlgeschlagen', 'Salvataggio non riuscito', 'Could not save');
  };
  let snapshot;
  function paint() {
    approved.checked = false;
    address = null;
    snapshot = outgoingCard({to:recipient.value,from:sender.value,town,message:message.value,lang,visit,re:reply}, preview,
      {world:form.elements.world?.checked, ideas:form.elements.ideas?.checked, previous:form.elements.previous?.checked});
    find('pre').textContent = snapshot ? cardText(snapshot) : tr('Kein Link. PNG oder PDF verwenden.', 'Nessun link. Usate PNG o PDF.', 'Link disabled. Use PNG or PDF.');
    status.textContent = '';
    error.hidden = back(g, {town, to:recipient.value, from:sender.value, message:message.value, matrix, date, scan: scan(visit)});
    for (const button of form.querySelectorAll('button')) button.disabled = !error.hidden || !message.value.trim() || !recipient.value.trim() || (!snapshot && ['copy','mail'].includes(button.value));
  }
  form.oninput = e => {
    if (e.target !== approved) { paint(); return; }
    address = approved.checked && snapshot ? link(snapshot) : null;
    address?.catch(() => {});
  };
  paint();
  const filename = '2050-' + town.replace(/[^\p{L}\p{N}]+/gu,'-') + '.png';
  if (navigator.canShare?.({files:[new File([''],filename,{type:'image/png'})]})) find('[value=share]').hidden = false;
  form.onsubmit = async e => {
    e.preventDefault();
    const action = e.submitter?.value;
    if (!approved.checked || !error.hidden || !message.value.trim() || !recipient.value.trim()) return;
    if (action === 'print') { window.print(); onSent?.(); return; }
    try {
      if (action === 'copy' || action === 'mail') {
        if (!address) return;
        const task = address, href = await task;
        if (task !== address || !approved.checked) return;
        if (action === 'mail' && href.length < 1800) {
          const text = tr('Guten Tag\n\nHier ist eine Postkarte aus dem Jahr 2050. Der Link öffnet sie im Browser, zusammen mit der Welt, aus der sie kommt.', 'Buongiorno\n\nEcco una cartolina dal 2050. Il link la apre nel browser, insieme al mondo da cui arriva.', 'Hello\n\nHere is a postcard from the year 2050. The link opens it in the browser, together with the world it comes from.');
          const a = document.createElement('a');
          a.href = `mailto:?subject=${encodeURIComponent(title + ': ' + greeting(visit) + ' ' + town)}&body=${encodeURIComponent(text + '\n\n' + href + '\n\n' + sender.value.trim())}`;
          a.click();
          status.textContent = tr('Die E-Mail ist vorbereitet. Adresse eintragen und senden.', 'L’e-mail è pronta. Inserite l’indirizzo e inviatela.', 'The email is ready. Add the address and send it.');
        } else {
          try {
            await navigator.clipboard.writeText(href);
            status.textContent = action === 'mail' ? tr('Der Link ist für einen E-Mail-Entwurf zu lang. Er ist jetzt kopiert: Fügt ihn in eure E-Mail ein.', 'Il link è troppo lungo per una bozza. Ora è copiato: incollatelo nella vostra e-mail.', 'The link is too long for an email draft. It has been copied: paste it into your email.')
              : tr('Der Link ist kopiert. Ihr könnt ihn zum Beispiel per E-Mail schicken.', 'Il link è copiato. Potete mandarlo per esempio per e-mail.', 'The link has been copied. You can send it by email, for example.');
          } catch { window.prompt(tr('Link kopieren', 'Copia il link', 'Copy link'), href); }
        }
        onSent?.();
        return;
      }
      const blob = await new Promise(resolve => cv.toBlob(resolve));
      if (!blob) throw Error();
      if (action === 'share') {
        await navigator.share({title, files:[new File([blob],filename,{type:'image/png'})]});
        onSent?.();
      } else {
        const a = document.createElement('a');
        a.href = URL.createObjectURL(blob); a.download = filename; a.click();
        setTimeout(() => URL.revokeObjectURL(a.href), 5000);
        onSent?.();
      }
    } catch (err) {
      if (err.name !== 'AbortError') status.textContent = tr('Bitte mit PDF versuchen.','Prova con il PDF.','Try saving as PDF instead.');
    }
  };
  dialog.showModal();
}
