/**
 * Dr. S.S. Lal — Professional Digital Dossier Controller
 * Single source of truth in index.html supporting two views:
 *   1) Default Scroll View (index.html): 2-up scrollable A4 spread overview
 *   2) Preview Mode (index.html?view=preview or preview.html): interactive
 *      single-page presentation viewer with Index, Prev/Next, Expand & Export.
 */
(() => {
  'use strict';

  const isPreview = document.documentElement.dataset.mode === 'preview';
  const pages = Array.from(document.querySelectorAll('.dossier-page'));
  const btnPrev = document.getElementById('btn-prev');
  const btnNext = document.getElementById('btn-next');
  const btnToc = document.getElementById('btn-toc');
  const btnTocClose = document.getElementById('btn-toc-close');
  const btnZoomOut = document.getElementById('btn-zoom-out');
  const btnZoomReset = document.getElementById('btn-zoom-reset');
  const btnZoomIn = document.getElementById('btn-zoom-in');
  const btnFullscreen = document.getElementById('btn-fullscreen');
  const btnPrint = document.getElementById('btn-print');
  const btnDockShare = document.getElementById('btn-dock-share');
  const btnOverviewShare = document.getElementById('btn-overview-share');
  const btnOverviewPrint = document.getElementById('btn-overview-print');
  const btnStartRounds = document.getElementById('btn-start-rounds');
  const elCurrent = document.getElementById('page-current');
  const elTotal = document.getElementById('page-total');
  const tocDialog = document.getElementById('toc-dialog');
  const tocList = document.getElementById('toc-list');
  const shareDialog = document.getElementById('share-dialog');
  const btnShareClose = document.getElementById('btn-share-close');
  const btnShareCopy = document.getElementById('btn-share-copy');
  const btnShareWhatsapp = document.getElementById('btn-share-whatsapp');
  const btnShareInstagram = document.getElementById('btn-share-instagram');
  const btnShareFacebook = document.getElementById('btn-share-facebook');
  const btnShareLinkedin = document.getElementById('btn-share-linkedin');
  const btnShareQrDownload = document.getElementById('btn-share-qr-download');
  const shareQrBox = document.getElementById('share-qr-box');
  const shareUrlPreview = document.getElementById('share-url-preview');
  const shareStatusEl = document.getElementById('share-status');
  const toastEl = document.getElementById('dossier-toast');
  const stageEl = document.getElementById('dossier-stage');
  const bookEl = document.querySelector('.dossier-book');
  const btnSaveVcard = document.getElementById('btn-save-vcard');

  let currentIndex = 0;
  let toastTimer = null;

  const pad2 = (n) => String(n).padStart(2, '0');

  function downloadVCard() {
    const vcardLines = [
      'BEGIN:VCARD',
      'VERSION:3.0',
      'N:Lal;S.S.;;Prof. Dr.;',
      'FN:Prof. Dr. S.S. Lal',
      'TEL;TYPE=CELL,VOICE:+918547731121',
      'TEL;TYPE=CELL,VOICE:+12023049926',
      'EMAIL;TYPE=INTERNET,PREF:drsslal@gmail.com',
      'URL:https://drsslal.in',
      "ADR;TYPE=HOME:;;4F Doctors' Village, Anayara PO;;Kerala;696029;India",
      'ADR;TYPE=WORK:;;2009 Westwood Forest Drive;Vienna;VA;22182;USA',
      'END:VCARD'
    ].join('\r\n');

    const blob = new Blob([vcardLines], { type: 'text/vcard;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'Dr_SS_Lal.vcf';
    document.body.appendChild(link);
    link.click();
    link.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1500);
    showToast('Saved Dr_SS_Lal.vcf');
  }

  btnSaveVcard?.addEventListener('click', downloadVCard);

  let shareStatusTimer = null;

  function showToast(message) {
    if (shareDialog?.open && shareStatusEl) {
      clearTimeout(shareStatusTimer);
      shareStatusEl.textContent = message;
      shareStatusEl.hidden = false;
      void shareStatusEl.offsetWidth;
      shareStatusEl.classList.add('is-visible');

      shareStatusTimer = setTimeout(() => {
        shareStatusEl.classList.remove('is-visible');
        shareStatusTimer = setTimeout(() => {
          shareStatusEl.hidden = true;
        }, 220);
      }, 2200);
      return;
    }

    if (!toastEl) return;
    clearTimeout(toastTimer);
    toastEl.textContent = message;
    toastEl.hidden = false;
    void toastEl.offsetWidth;
    toastEl.classList.add('is-visible');

    toastTimer = setTimeout(() => {
      toastEl.classList.remove('is-visible');
      toastTimer = setTimeout(() => {
        toastEl.hidden = true;
      }, 280);
    }, 2200);
  }

  /* ========================================================================
     SHARE & SELF-CONTAINED DYNAMIC QR CODE GENERATOR (ISO/IEC 18004, EC-M)
     ======================================================================== */
  const QR_SPEC_M = [
    null,
    { size: 21, total: 16, ec: 10, b1: 1, d1: 16, b2: 0, d2: 0, align: [], rem: 0 },
    { size: 25, total: 28, ec: 16, b1: 1, d1: 28, b2: 0, d2: 0, align: [6, 18], rem: 7 },
    { size: 29, total: 44, ec: 26, b1: 1, d1: 44, b2: 0, d2: 0, align: [6, 22], rem: 7 },
    { size: 33, total: 64, ec: 18, b1: 2, d1: 32, b2: 0, d2: 0, align: [6, 26], rem: 7 },
    { size: 37, total: 86, ec: 24, b1: 2, d1: 43, b2: 0, d2: 0, align: [6, 30], rem: 7 },
    { size: 41, total: 108, ec: 16, b1: 4, d1: 27, b2: 0, d2: 0, align: [6, 34], rem: 7 },
    { size: 45, total: 124, ec: 18, b1: 4, d1: 31, b2: 0, d2: 0, align: [6, 22, 38], rem: 0 },
    { size: 49, total: 154, ec: 22, b1: 2, d1: 38, b2: 2, d2: 39, align: [6, 24, 42], rem: 0 },
    { size: 53, total: 182, ec: 22, b1: 3, d1: 36, b2: 2, d2: 37, align: [6, 26, 46], rem: 0 },
    { size: 57, total: 216, ec: 26, b1: 4, d1: 43, b2: 1, d2: 44, align: [6, 28, 50], rem: 0 }
  ];

  const GF_EXP = new Uint8Array(512);
  const GF_LOG = new Uint8Array(256);
  (() => {
    let x = 1;
    for (let i = 0; i < 255; i++) {
      GF_EXP[i] = x;
      GF_LOG[x] = i;
      x <<= 1;
      if (x & 0x100) x ^= 0x11d;
    }
    for (let i = 255; i < 512; i++) GF_EXP[i] = GF_EXP[i - 255];
  })();

  function gfMul(a, b) {
    return a === 0 || b === 0 ? 0 : GF_EXP[GF_LOG[a] + GF_LOG[b]];
  }

  function rsGeneratorPoly(deg) {
    let poly = [1];
    for (let i = 0; i < deg; i++) {
      const next = new Array(poly.length + 1).fill(0);
      const factor = GF_EXP[i];
      for (let j = 0; j < poly.length; j++) {
        next[j] ^= poly[j];
        next[j + 1] ^= gfMul(poly[j], factor);
      }
      poly = next;
    }
    return poly;
  }

  function rsComputeEc(data, ecLen) {
    const gen = rsGeneratorPoly(ecLen);
    const res = new Uint8Array(ecLen);
    for (let i = 0; i < data.length; i++) {
      const factor = data[i] ^ res[0];
      res.copyWithin(0, 1);
      res[ecLen - 1] = 0;
      for (let j = 0; j < ecLen; j++) {
        res[j] ^= gfMul(gen[j + 1], factor);
      }
    }
    return res;
  }

  function bchFormatInfo(mask) {
    const data = mask & 7; // EC-M = 00
    let rem = data << 10;
    for (let i = 4; i >= 0; i--) {
      if (rem & (1 << (i + 10))) rem ^= 0x537 << i;
    }
    return ((data << 10) | rem) ^ 0x5412;
  }

  function bchVersionInfo(ver) {
    let rem = ver << 12;
    for (let i = 5; i >= 0; i--) {
      if (rem & (1 << (i + 12))) rem ^= 0x1f25 << i;
    }
    return (ver << 12) | rem;
  }

  function createQrMatrix(text) {
    const bytes = new TextEncoder().encode(text);
    let ver = 1;
    while (ver <= 10) {
      const cap = QR_SPEC_M[ver].total - (ver <= 9 ? 2 : 3);
      if (bytes.length <= cap) break;
      ver++;
    }
    if (ver > 10) {
      throw new Error('URL too long for QR v10');
    }

    const spec = QR_SPEC_M[ver];
    const bits = [];
    const pushBits = (val, len) => {
      for (let i = len - 1; i >= 0; i--) bits.push((val >> i) & 1);
    };

    // Byte mode (0100)
    pushBits(0b0100, 4);
    pushBits(bytes.length, ver <= 9 ? 8 : 16);
    for (const b of bytes) pushBits(b, 8);

    const maxBits = spec.total * 8;
    pushBits(0, Math.min(4, maxBits - bits.length));
    while (bits.length % 8 !== 0) bits.push(0);
    let padToggle = true;
    while (bits.length < maxBits) {
      pushBits(padToggle ? 0xec : 0x11, 8);
      padToggle = !padToggle;
    }

    const rawBytes = new Uint8Array(spec.total);
    for (let i = 0; i < spec.total; i++) {
      let val = 0;
      for (let b = 0; b < 8; b++) val = (val << 1) | bits[i * 8 + b];
      rawBytes[i] = val;
    }

    // Split into blocks and compute RS EC
    const dataBlocks = [];
    const ecBlocks = [];
    let offset = 0;
    for (let i = 0; i < spec.b1; i++) {
      const blk = rawBytes.slice(offset, offset + spec.d1);
      offset += spec.d1;
      dataBlocks.push(blk);
      ecBlocks.push(rsComputeEc(blk, spec.ec));
    }
    for (let i = 0; i < spec.b2; i++) {
      const blk = rawBytes.slice(offset, offset + spec.d2);
      offset += spec.d2;
      dataBlocks.push(blk);
      ecBlocks.push(rsComputeEc(blk, spec.ec));
    }

    const codewords = [];
    const maxDataLen = Math.max(spec.d1, spec.d2);
    for (let i = 0; i < maxDataLen; i++) {
      for (const blk of dataBlocks) if (i < blk.length) codewords.push(blk[i]);
    }
    for (let i = 0; i < spec.ec; i++) {
      for (const blk of ecBlocks) codewords.push(blk[i]);
    }

    const n = spec.size;
    const base = Array.from({ length: n }, () => new Int8Array(n).fill(-1));
    const isFunc = Array.from({ length: n }, () => new Uint8Array(n));

    const setFunc = (r, c, v) => {
      if (r < 0 || r >= n || c < 0 || c >= n) return;
      base[r][c] = v ? 1 : 0;
      isFunc[r][c] = 1;
    };

    const drawFinder = (top, left) => {
      for (let r = -1; r <= 7; r++) {
        for (let c = -1; c <= 7; c++) {
          const inOuter = r >= 0 && r <= 6 && c >= 0 && c <= 6;
          const dark =
            inOuter &&
            (r === 0 || r === 6 || c === 0 || c === 6 || (r >= 2 && r <= 4 && c >= 2 && c <= 4));
          setFunc(top + r, left + c, dark);
        }
      }
    };

    drawFinder(0, 0);
    drawFinder(0, n - 7);
    drawFinder(n - 7, 0);

    for (let i = 8; i < n - 8; i++) {
      setFunc(6, i, i % 2 === 0);
      setFunc(i, 6, i % 2 === 0);
    }

    // Alignment patterns
    for (const r0 of spec.align) {
      for (const c0 of spec.align) {
        if ((r0 <= 8 && c0 <= 8) || (r0 <= 8 && c0 >= n - 9) || (r0 >= n - 9 && c0 <= 8)) continue;
        for (let dr = -2; dr <= 2; dr++) {
          for (let dc = -2; dc <= 2; dc++) {
            setFunc(r0 + dr, c0 + dc, Math.max(Math.abs(dr), Math.abs(dc)) !== 1);
          }
        }
      }
    }

    // Reserve format areas + dark module
    for (let i = 0; i <= 8; i++) {
      if (!isFunc[8][i]) setFunc(8, i, 0);
      if (!isFunc[i][8]) setFunc(i, 8, 0);
    }
    for (let i = 0; i < 8; i++) {
      if (!isFunc[8][n - 1 - i]) setFunc(8, n - 1 - i, 0);
      if (!isFunc[n - 1 - i][8]) setFunc(n - 1 - i, 8, 0);
    }
    setFunc(n - 8, 8, 1);

    // Version info for v7..10
    if (ver >= 7) {
      const vBits = bchVersionInfo(ver);
      for (let i = 0; i < 18; i++) {
        const bit = (vBits >> i) & 1;
        const a = Math.floor(i / 3);
        const b = i % 3;
        setFunc(a, n - 11 + b, bit);
        setFunc(n - 11 + b, a, bit);
      }
    }

    // Place data bits in zig-zag
    const dataBits = [];
    for (const cw of codewords) {
      for (let b = 7; b >= 0; b--) dataBits.push((cw >> b) & 1);
    }
    for (let i = 0; i < spec.rem; i++) dataBits.push(0);

    let bitIdx = 0;
    let upward = true;
    for (let right = n - 1; right >= 1; right -= 2) {
      if (right === 6) right = 5;
      for (let step = 0; step < n; step++) {
        const r = upward ? n - 1 - step : step;
        for (let dx = 0; dx < 2; dx++) {
          const c = right - dx;
          if (!isFunc[r][c]) {
            base[r][c] = bitIdx < dataBits.length ? dataBits[bitIdx++] : 0;
          }
        }
      }
      upward = !upward;
    }

    const applyMaskAndFormat = (mask) => {
      const m = base.map((row) => Int8Array.from(row));
      for (let r = 0; r < n; r++) {
        for (let c = 0; c < n; c++) {
          if (isFunc[r][c]) continue;
          let invert = false;
          switch (mask) {
            case 0: invert = (r + c) % 2 === 0; break;
            case 1: invert = r % 2 === 0; break;
            case 2: invert = c % 3 === 0; break;
            case 3: invert = (r + c) % 3 === 0; break;
            case 4: invert = (Math.floor(r / 2) + Math.floor(c / 3)) % 2 === 0; break;
            case 5: invert = ((r * c) % 2 + (r * c) % 3) === 0; break;
            case 6: invert = (((r * c) % 2 + (r * c) % 3) % 2) === 0; break;
            case 7: invert = (((r + c) % 2 + (r * c) % 3) % 2) === 0; break;
          }
          if (invert) m[r][c] ^= 1;
        }
      }

      const fmt = bchFormatInfo(mask);
      for (let i = 0; i <= 5; i++) m[8][i] = (fmt >> (14 - i)) & 1;
      m[8][7] = (fmt >> 8) & 1;
      m[8][8] = (fmt >> 7) & 1;
      m[7][8] = (fmt >> 6) & 1;
      for (let i = 9; i <= 14; i++) m[14 - i][8] = (fmt >> (14 - i)) & 1;

      for (let i = 0; i < 8; i++) m[8][n - 1 - i] = (fmt >> i) & 1;
      for (let i = 0; i < 7; i++) m[n - 1 - i][8] = (fmt >> (14 - i)) & 1;
      return m;
    };

    const scoreMatrix = (m) => {
      let pen = 0;
      for (let r = 0; r < n; r++) {
        let run = 1;
        for (let c = 1; c < n; c++) {
          if (m[r][c] === m[r][c - 1]) {
            run++;
            if (run === 5) pen += 3;
            else if (run > 5) pen += 1;
          } else run = 1;
        }
      }
      for (let c = 0; c < n; c++) {
        let run = 1;
        for (let r = 1; r < n; r++) {
          if (m[r][c] === m[r - 1][c]) {
            run++;
            if (run === 5) pen += 3;
            else if (run > 5) pen += 1;
          } else run = 1;
        }
      }
      for (let r = 0; r < n - 1; r++) {
        for (let c = 0; c < n - 1; c++) {
          const v = m[r][c];
          if (v === m[r][c + 1] && v === m[r + 1][c] && v === m[r + 1][c + 1]) pen += 3;
        }
      }
      return pen;
    };

    let bestMask = 0;
    let bestScore = Infinity;
    let bestMatrix = null;
    for (let mask = 0; mask < 8; mask++) {
      const candidate = applyMaskAndFormat(mask);
      const s = scoreMatrix(candidate);
      if (s < bestScore) {
        bestScore = s;
        bestMask = mask;
        bestMatrix = candidate;
      }
    }
    return bestMatrix;
  }

  function renderQrSvg(text) {
    const matrix = createQrMatrix(text);
    const n = matrix.length;
    const paths = [];
    for (let r = 0; r < n; r++) {
      for (let c = 0; c < n; c++) {
        if (matrix[r][c] === 1) {
          paths.push(`M${c},${r}h1v1h-1z`);
        }
      }
    }
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 ${n} ${n}" shape-rendering="crispEdges" role="img" aria-label="QR code for current URL"><rect width="${n}" height="${n}" fill="#ffffff"/><path d="${paths.join('')}" fill="#141518"/></svg>`;
  }

  async function copyUrlToClipboard(url) {
    if (navigator.clipboard?.writeText) {
      try {
        await navigator.clipboard.writeText(url);
        return true;
      } catch {
        // fallback below
      }
    }
    const tmp = document.createElement('textarea');
    tmp.value = url;
    tmp.setAttribute('readonly', '');
    tmp.style.position = 'fixed';
    tmp.style.opacity = '0';
    document.body.appendChild(tmp);
    tmp.select();
    let ok = false;
    try {
      ok = document.execCommand('copy');
    } catch {
      ok = false;
    }
    tmp.remove();
    return ok;
  }

  function openShareDialog() {
    const url = window.location.href;
    if (btnShareWhatsapp) {
      const msg = `Prof. Dr. S.S. Lal — Digital Dossier\n${url}`;
      btnShareWhatsapp.href = `https://wa.me/?text=${encodeURIComponent(msg)}`;
    }
    if (btnShareFacebook) {
      btnShareFacebook.href = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(url)}`;
    }
    if (btnShareLinkedin) {
      btnShareLinkedin.href = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(url)}`;
    }
    if (shareUrlPreview) {
      shareUrlPreview.textContent = url;
    }
    if (shareQrBox) {
      try {
        shareQrBox.innerHTML = renderQrSvg(url);
      } catch {
        shareQrBox.textContent = 'QR unavailable for this URL length.';
      }
    }
    shareDialog?.showModal();
  }

  btnShareClose?.addEventListener('click', () => shareDialog?.close());
  shareDialog?.addEventListener('click', (event) => {
    if (event.target === shareDialog) shareDialog.close();
  });

  btnShareCopy?.addEventListener('click', async () => {
    const ok = await copyUrlToClipboard(window.location.href);
    if (ok) {
      btnShareCopy.classList.add('is-copied');
      setTimeout(() => btnShareCopy.classList.remove('is-copied'), 1500);
      showToast('Link copied to clipboard');
    } else {
      showToast('Unable to copy link');
    }
  });

  btnShareInstagram?.addEventListener('click', async () => {
    const url = window.location.href;
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Prof. Dr. S.S. Lal — Digital Dossier',
          text: 'View the Digital Dossier of Prof. Dr. S.S. Lal',
          url
        });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    await copyUrlToClipboard(url);
    showToast('Link copied — paste in Instagram');
    window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');
  });

  btnShareQrDownload?.addEventListener('click', () => {
    const svgEl = shareQrBox?.querySelector('svg');
    if (!svgEl) return;
    const svgData = new XMLSerializer().serializeToString(svgEl);
    const svgBlob = new Blob([svgData], { type: 'image/svg+xml;charset=utf-8' });
    const svgUrl = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      const size = 512;
      const pad = 40;
      const canvas = document.createElement('canvas');
      canvas.width = size;
      canvas.height = size;
      const ctx = canvas.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, size, size);
      ctx.imageSmoothingEnabled = false;
      ctx.drawImage(img, pad, pad, size - pad * 2, size - pad * 2);
      URL.revokeObjectURL(svgUrl);
      canvas.toBlob((pngBlob) => {
        if (!pngBlob) return;
        const a = document.createElement('a');
        a.href = URL.createObjectURL(pngBlob);
        a.download = 'Dr_SS_Lal_Dossier_QR.png';
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(a.href), 1500);
        showToast('QR code downloaded');
      }, 'image/png');
    };
    img.src = svgUrl;
  });

  async function downloadPdfDirect(event) {
    event.preventDefault();
    const pdfPath = 'assets/Dr-SS-Lal-Digital-Dossier.pdf';
    const fileName = 'Dr-SS-Lal-Digital-Dossier.pdf';
    showToast('Preparing PDF download...');

    try {
      const res = await fetch(pdfPath);
      if (!res.ok) throw new Error('PDF fetch failed');
      const buf = await res.arrayBuffer();
      // application/octet-stream forces iOS Safari / standalone PWA to download instead of navigating into inline PDF viewer
      const blob = new Blob([buf], { type: 'application/octet-stream' });
      const blobUrl = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = blobUrl;
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(blobUrl), 4000);
      showToast('PDF download started');
    } catch {
      window.open(pdfPath, '_blank', 'noopener,noreferrer');
    }
  }

  /* ========================================================================
     SCROLL OVERVIEW MODE (Default: index.html)
     ======================================================================== */
  if (!isPreview) {
    // Ensure all pages are accessible and add subtle per-page Preview pills
    pages.forEach((page, idx) => {
      page.setAttribute('aria-hidden', 'false');

      const pill = document.createElement('a');
      pill.className = 'page-preview-pill';
      pill.href = `index.html?view=preview#${page.id || `page-${idx + 1}`}`;
      pill.setAttribute('aria-label', `Preview Page ${idx + 1}`);
      pill.innerHTML = `<span>${pad2(idx + 1)}</span> Preview &#8599;`;
      page.appendChild(pill);
    });

    // Cover CTA smoothly scrolls to Page 02 in scroll overview
    btnStartRounds?.addEventListener('click', () => {
      pages[1]?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    });

    // Open Share & Dynamic QR Dialog from overview header Share button
    btnOverviewShare?.addEventListener('click', openShareDialog);
    if (new URLSearchParams(window.location.search).get('share') === '1') {
      openShareDialog();
    }

    // Direct PDF download from overview header
    btnOverviewPrint?.addEventListener('click', downloadPdfDirect);

    return;
  }

  /* ========================================================================
     PREVIEW PRESENTATION MODE (index.html?view=preview)
     ======================================================================== */

  function buildToc() {
    if (!tocList) return;
    tocList.innerHTML = '';

    pages.forEach((page, idx) => {
      const li = document.createElement('li');
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'toc-item-btn';
      btn.dataset.index = String(idx);

      const numSpan = document.createElement('span');
      numSpan.className = 'toc-item-num';
      numSpan.textContent = pad2(idx + 1);

      const titleSpan = document.createElement('span');
      titleSpan.textContent = page.dataset.title || `Page ${idx + 1}`;

      btn.append(numSpan, titleSpan);
      btn.addEventListener('click', () => {
        goToPage(idx);
        tocDialog?.close();
      });

      li.appendChild(btn);
      tocList.appendChild(li);
    });
  }

  function updateUI() {
    pages.forEach((page, idx) => {
      const active = idx === currentIndex;
      page.classList.toggle('is-active', active);
      page.setAttribute('aria-hidden', active ? 'false' : 'true');
    });

    if (elCurrent) elCurrent.textContent = pad2(currentIndex + 1);
    if (elTotal) elTotal.textContent = pad2(pages.length);

    if (btnPrev) btnPrev.disabled = currentIndex <= 0;
    if (btnNext) btnNext.disabled = currentIndex >= pages.length - 1;

    if (tocList) {
      tocList.querySelectorAll('.toc-item-btn').forEach((btn, idx) => {
        btn.classList.toggle('is-current', idx === currentIndex);
        btn.setAttribute('aria-current', idx === currentIndex ? 'page' : 'false');
      });
    }
  }

  function goToPage(index, { updateHash = true } = {}) {
    const clamped = Math.max(0, Math.min(pages.length - 1, index));
    if (clamped !== currentIndex && zoom > 1.001) {
      setZoom(1);
    }
    currentIndex = clamped;
    updateUI();

    if (updateHash && pages[currentIndex]?.id) {
      history.replaceState(null, '', `?view=preview#${pages[currentIndex].id}`);
    }
  }

  function nextPage() {
    if (currentIndex < pages.length - 1) {
      goToPage(currentIndex + 1);
    }
  }

  function prevPage() {
    if (currentIndex > 0) {
      goToPage(currentIndex - 1);
    }
  }

  /* ========================================================================
     ZOOM & DRAG-TO-PAN CONTROLLER (Preview Mode)
     ======================================================================== */
  const MIN_ZOOM = 1;
  const MAX_ZOOM = 3;
  const ZOOM_STEP = 0.25;

  let zoom = 1;
  let panX = 0;
  let panY = 0;
  let isDragging = false;
  let dragMoved = false;
  let dragPointerId = null;
  let dragStartX = 0;
  let dragStartY = 0;
  let dragStartPanX = 0;
  let dragStartPanY = 0;

  function clampPan() {
    if (!bookEl || zoom <= 1.001) {
      panX = 0;
      panY = 0;
      return;
    }

    const baseW = bookEl.offsetWidth || 600;
    const baseH = bookEl.offsetHeight || 848;
    const maxX = Math.max(0, (baseW * (zoom - 1)) / 2 + 48);
    const maxY = Math.max(0, (baseH * (zoom - 1)) / 2 + 48);

    panX = Math.max(-maxX, Math.min(maxX, panX));
    panY = Math.max(-maxY, Math.min(maxY, panY));
  }

  function applyZoomTransform() {
    if (!bookEl) return;

    bookEl.style.setProperty('--zoom', zoom.toFixed(4));
    bookEl.style.setProperty('--pan-x', `${panX.toFixed(1)}px`);
    bookEl.style.setProperty('--pan-y', `${panY.toFixed(1)}px`);

    const zoomed = zoom > 1.001;
    bookEl.classList.toggle('is-zoomed', zoomed);
    bookEl.classList.toggle('is-dragging', isDragging);

    if (btnZoomReset) {
      btnZoomReset.textContent = `${Math.round(zoom * 100)}%`;
      btnZoomReset.classList.toggle('is-active', zoomed);
      btnZoomReset.disabled = !zoomed;
    }
    if (btnZoomOut) btnZoomOut.disabled = zoom <= MIN_ZOOM + 0.001;
    if (btnZoomIn) btnZoomIn.disabled = zoom >= MAX_ZOOM - 0.001;
  }

  function setZoom(nextZoom, { focalClientX, focalClientY } = {}) {
    const prevZoom = zoom;
    const clampedZoom = Math.max(MIN_ZOOM, Math.min(MAX_ZOOM, Math.round(nextZoom * 100) / 100));

    if (clampedZoom <= MIN_ZOOM + 0.001) {
      zoom = MIN_ZOOM;
      panX = 0;
      panY = 0;
      applyZoomTransform();
      return;
    }

    if (
      bookEl &&
      typeof focalClientX === 'number' &&
      typeof focalClientY === 'number' &&
      prevZoom > 0
    ) {
      const rect = bookEl.getBoundingClientRect();
      const cx = rect.left + rect.width / 2;
      const cy = rect.top + rect.height / 2;
      const offsetX = focalClientX - cx;
      const offsetY = focalClientY - cy;
      const ratio = clampedZoom / prevZoom;
      panX -= offsetX * (ratio - 1);
      panY -= offsetY * (ratio - 1);
    }

    zoom = clampedZoom;
    clampPan();
    applyZoomTransform();
  }

  btnZoomIn?.addEventListener('click', () => setZoom(zoom + ZOOM_STEP));
  btnZoomOut?.addEventListener('click', () => setZoom(zoom - ZOOM_STEP));
  btnZoomReset?.addEventListener('click', () => setZoom(1));

  // Drag-to-Pan when zoomed in
  bookEl?.addEventListener('pointerdown', (event) => {
    if (zoom <= 1.001 || event.button !== 0) return;
    if (event.target.closest('a, button, [data-goto]')) return;

    isDragging = true;
    dragMoved = false;
    dragPointerId = event.pointerId;
    dragStartX = event.clientX;
    dragStartY = event.clientY;
    dragStartPanX = panX;
    dragStartPanY = panY;

    bookEl.setPointerCapture(event.pointerId);
    applyZoomTransform();
  });

  bookEl?.addEventListener('pointermove', (event) => {
    if (!isDragging || event.pointerId !== dragPointerId) return;

    const dx = event.clientX - dragStartX;
    const dy = event.clientY - dragStartY;
    if (Math.abs(dx) > 4 || Math.abs(dy) > 4) {
      dragMoved = true;
    }

    panX = dragStartPanX + dx;
    panY = dragStartPanY + dy;
    clampPan();
    applyZoomTransform();
  });

  function endDrag(event) {
    if (!isDragging || (event.pointerId !== undefined && event.pointerId !== dragPointerId)) return;
    isDragging = false;
    if (dragPointerId !== null && bookEl?.hasPointerCapture(dragPointerId)) {
      bookEl.releasePointerCapture(dragPointerId);
    }
    dragPointerId = null;
    applyZoomTransform();
  }

  bookEl?.addEventListener('pointerup', endDrag);
  bookEl?.addEventListener('pointercancel', endDrag);
  bookEl?.addEventListener('click', (event) => {
    if (dragMoved) {
      event.preventDefault();
      event.stopPropagation();
      dragMoved = false;
    }
  }, true);

  // Double-click to toggle 175% / 100% zoom centered on cursor
  bookEl?.addEventListener('dblclick', (event) => {
    if (event.target.closest('a, button, [data-goto]')) return;
    if (zoom > 1.001) {
      setZoom(1);
    } else {
      setZoom(1.75, { focalClientX: event.clientX, focalClientY: event.clientY });
    }
  });

  // Mouse wheel / trackpad pinch zoom on stage
  stageEl?.addEventListener('wheel', (event) => {
    if (tocDialog?.open) return;
    event.preventDefault();
    const delta = event.ctrlKey ? -event.deltaY * 0.01 : -Math.sign(event.deltaY) * 0.15;
    setZoom(zoom + delta, { focalClientX: event.clientX, focalClientY: event.clientY });
  }, { passive: false });

  window.addEventListener('resize', () => {
    if (zoom > 1.001) {
      clampPan();
      applyZoomTransform();
    }
  });

  // Cover CTA ("Let's Take The Rounds.") -> Flip to Page 2
  btnStartRounds?.addEventListener('click', nextPage);

  // In-page navigation triggers ([data-goto])
  document.querySelectorAll('[data-goto]').forEach((trigger) => {
    trigger.addEventListener('click', () => {
      const targetPage = Number.parseInt(trigger.dataset.goto, 10);
      if (!Number.isNaN(targetPage) && targetPage >= 1 && targetPage <= pages.length) {
        goToPage(targetPage - 1);
      }
    });
  });

  // Dock Navigation
  btnPrev?.addEventListener('click', prevPage);
  btnNext?.addEventListener('click', nextPage);

  // Table of Contents Dialog (light-dismiss on backdrop click)
  btnToc?.addEventListener('click', () => {
    tocDialog?.showModal();
  });

  btnTocClose?.addEventListener('click', () => {
    tocDialog?.close();
  });

  tocDialog?.addEventListener('click', (event) => {
    if (event.target === tocDialog) {
      tocDialog.close();
    }
  });

  // Share & Dynamic QR Dialog (Preview Mode dock)
  btnDockShare?.addEventListener('click', openShareDialog);

  // Fullscreen Toggle
  async function toggleFullscreen() {
    try {
      if (!document.fullscreenElement) {
        await document.documentElement.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      showToast('Fullscreen is unavailable in this browser window.');
    }
  }

  btnFullscreen?.addEventListener('click', toggleFullscreen);

  // Direct PDF download from dock
  btnPrint?.addEventListener('click', downloadPdfDirect);

  // Keyboard Navigation & Zoom Shortcuts
  document.addEventListener('keydown', (event) => {
    if (tocDialog?.open || shareDialog?.open) return;

    if ((event.metaKey || event.ctrlKey) && !event.altKey) {
      if (event.key === '=' || event.key === '+') {
        event.preventDefault();
        setZoom(zoom + ZOOM_STEP);
      } else if (event.key === '-' || event.key === '_') {
        event.preventDefault();
        setZoom(zoom - ZOOM_STEP);
      } else if (event.key === '0') {
        event.preventDefault();
        setZoom(1);
      }
      return;
    }

    if (event.altKey) return;

    switch (event.key) {
      case 'ArrowRight':
      case 'PageDown':
        event.preventDefault();
        nextPage();
        break;
      case 'ArrowLeft':
      case 'PageUp':
        event.preventDefault();
        prevPage();
        break;
      case 'Home':
        event.preventDefault();
        goToPage(0);
        break;
      case 'End':
        event.preventDefault();
        goToPage(pages.length - 1);
        break;
      case '+':
      case '=':
        event.preventDefault();
        setZoom(zoom + ZOOM_STEP);
        break;
      case '-':
      case '_':
        event.preventDefault();
        setZoom(zoom - ZOOM_STEP);
        break;
      case '0':
        event.preventDefault();
        setZoom(1);
        break;
      case 'f':
      case 'F':
        event.preventDefault();
        toggleFullscreen();
        break;
      default:
        break;
    }
  });

  // Touch Swipe Support (only when not zoomed in)
  let touchStartX = 0;
  let touchStartY = 0;

  stageEl?.addEventListener('touchstart', (event) => {
    if (zoom > 1.001) return;
    const touch = event.changedTouches[0];
    touchStartX = touch.clientX;
    touchStartY = touch.clientY;
  }, { passive: true });

  stageEl?.addEventListener('touchend', (event) => {
    if (zoom > 1.001) return;
    const touch = event.changedTouches[0];
    const dx = touch.clientX - touchStartX;
    const dy = touch.clientY - touchStartY;

    if (Math.abs(dx) > 56 && Math.abs(dx) > Math.abs(dy) * 1.4) {
      if (dx < 0) nextPage();
      else prevPage();
    }
  }, { passive: true });

  // Deep-link support (#page-1 .. #page-12)
  function syncFromHash() {
    const hash = window.location.hash.replace('#', '');
    if (!hash) return;
    const idx = pages.findIndex((p) => p.id === hash);
    if (idx !== -1) {
      goToPage(idx, { updateHash: false });
    }
  }

  window.addEventListener('hashchange', syncFromHash);

  // Initialize Preview Mode
  buildToc();
  syncFromHash();
  updateUI();
  applyZoomTransform();
})();
