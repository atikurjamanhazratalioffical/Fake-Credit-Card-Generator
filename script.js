const $ = id => document.getElementById(id);
let capturedDataUrl = null;

/* ────────────────────────────
   HELPERS
──────────────────────────── */
function displayNumber(raw) {
  let p = raw.padEnd(16, '*');
  return [0, 1, 2, 3].map(i => p.slice(i * 4, i * 4 + 4)).join(' ');
}

/* ────────────────────────────
   INPUT LISTENERS
──────────────────────────── */
$('inp-number').addEventListener('input', function () {
  let raw = this.value.replace(/\D/g, '');
  this.value = raw.match(/.{1,4}/g)?.join(' ') || '';
  let d = raw.length ? displayNumber(raw) : '1234 5*** **** ****';
  $('live-number').textContent   = d;
  $('modal-number').textContent  = d;
  let backNum = raw.length
    ? ('**** **** **** ' + raw.slice(-4).padEnd(4, '*'))
    : '**** **** **** ****';
  $('back-number').textContent       = backNum;
  $('modal-back-number').textContent = backNum;
});

$('inp-name').addEventListener('input', function () {
  let v = this.value.toUpperCase() || 'FULL NAME';
  $('live-name').textContent  = v;
  $('modal-name').textContent = v;
});

function updateExpiry() {
  let m = $('inp-month').value || 'MM';
  let y = $('inp-year').value  || 'YY';
  let v = m + '/' + y;
  $('live-expiry').textContent       = v;
  $('modal-expiry').textContent      = v;
  $('back-expiry').textContent       = v;
  $('modal-back-expiry').textContent = v;
}
$('inp-month').addEventListener('input', function () {
  this.value = this.value.replace(/\D/g, '').slice(0, 2);
  if (parseInt(this.value) > 12) this.value = '12';
  updateExpiry();
});
$('inp-year').addEventListener('input', function () {
  this.value = this.value.replace(/\D/g, '').slice(0, 2);
  updateExpiry();
});

/* CVV — flip card to back */
$('inp-cvv').addEventListener('focus', () => $('cardScene').classList.add('flipped'));
$('inp-cvv').addEventListener('blur',  () => $('cardScene').classList.remove('flipped'));
$('inp-cvv').addEventListener('input', function () {
  this.value = this.value.replace(/\D/g, '');
  $('live-cvv').textContent   = this.value || '•••';
  $('modal-cvv').textContent  = this.value || '•••';
});

/* ────────────────────────────
   MODAL
──────────────────────────── */
function openModal() {
  $('cardScene').classList.remove('flipped');
  capturedDataUrl = null;
  $('preview-img').style.display        = 'none';
  $('capture-card').style.display       = 'block';
  $('capture-card-back').style.display  = 'block';
  $('loading-msg').style.display        = 'none';
  $('modal').classList.add('active');
  setTimeout(captureCard, 500);
}

function closeModal() {
  $('modal').classList.remove('active');
  $('capture-card').style.display       = 'block';
  $('capture-card-back').style.display  = 'block';
  $('preview-img').style.display        = 'none';
}

$('modal').addEventListener('click', e => {
  if (e.target === $('modal')) closeModal();
});

/* ────────────────────────────
   CAPTURE — front + back combined
──────────────────────────── */
function captureCard() {
  $('loading-msg').style.display  = 'block';
  $('loading-msg').textContent    = '⏳ Generating card image...';

  const front = $('capture-card');
  const back  = $('capture-card-back');
  const opts  = { scale: 2, useCORS: true, backgroundColor: null, logging: false };

  Promise.all([
    html2canvas(front, opts),
    html2canvas(back,  opts)
  ]).then(([cvFront, cvBack]) => {
    const GAP = 56;  // gap between the two cards
    const PAD = 32;  // outer padding
    const W   = cvFront.width;
    const H   = cvFront.height;

    const combined = document.createElement('canvas');
    combined.width  = W + PAD * 2;
    combined.height = H * 2 + GAP + PAD * 2;

    const ctx = combined.getContext('2d');
    ctx.fillStyle = '#0a0a14';
    ctx.fillRect(0, 0, combined.width, combined.height);

    ctx.drawImage(cvFront, PAD, PAD,           W, H);   // front
    ctx.drawImage(cvBack,  PAD, PAD + H + GAP, W, H);   // back

    capturedDataUrl = combined.toDataURL('image/png');

    const img   = $('preview-img');
    img.src     = capturedDataUrl;
    img.style.display = 'block';

    front.style.display = 'none';
    back.style.display  = 'none';
    $('loading-msg').style.display = 'none';
  }).catch(() => {
    $('loading-msg').textContent = 'Preview ready — click Download or Print.';
  });
}

/* ────────────────────────────
   DOWNLOAD
──────────────────────────── */
function doDownload() {
  if (!capturedDataUrl) {
    alert('Please wait, card is still rendering...');
    return;
  }
  const a = document.createElement('a');
  a.href     = capturedDataUrl;
  a.download = 'my-credit-card.png';
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
}

/* ────────────────────────────
   PRINT
──────────────────────────── */
function doPrint() {
  if (!capturedDataUrl) {
    alert('Please wait, card is still rendering...');
    return;
  }
  const win = window.open('', '_blank');
  win.document.write(`
    <!DOCTYPE html><html><head>
    <title>Print Card</title>
    <style>
      * { margin:0; padding:0; }
      body {
        background:#fff;
        display:flex; align-items:center; justify-content:center;
        min-height:100vh; padding:20px;
      }
      img {
        max-width:440px; width:100%;
        border-radius:12px; box-shadow:0 8px 32px rgba(0,0,0,.15);
      }
      @media print {
        body { margin:0; padding:0; }
        img  { max-width:100%; box-shadow:none; border-radius:0; }
      }
    </style>
    </head><body>
    <img src="${capturedDataUrl}" onload="window.print(); window.close();">
    </body></html>
  `);
  win.document.close();
}
