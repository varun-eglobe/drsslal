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
  const btnOverviewShare = document.getElementById('btn-overview-share');
  const btnOverviewPrint = document.getElementById('btn-overview-print');
  const btnStartRounds = document.getElementById('btn-start-rounds');
  const elCurrent = document.getElementById('page-current');
  const elTotal = document.getElementById('page-total');
  const tocDialog = document.getElementById('toc-dialog');
  const tocList = document.getElementById('toc-list');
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

  function showToast(message) {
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

    // Copy dossier URL from overview header Share button
    btnOverviewShare?.addEventListener('click', async () => {
      const url = window.location.href;
      let copied = false;

      if (navigator.clipboard?.writeText) {
        try {
          await navigator.clipboard.writeText(url);
          copied = true;
        } catch {
          copied = false;
        }
      }

      if (!copied) {
        const tmp = document.createElement('textarea');
        tmp.value = url;
        tmp.setAttribute('readonly', '');
        tmp.style.position = 'fixed';
        tmp.style.opacity = '0';
        document.body.appendChild(tmp);
        tmp.select();
        try {
          copied = document.execCommand('copy');
        } catch {
          copied = false;
        }
        tmp.remove();
      }

      if (copied) {
        const label = btnOverviewShare.querySelector('span');
        if (label) {
          label.textContent = 'Copied';
          setTimeout(() => {
            label.textContent = 'Share';
          }, 1800);
        }
        showToast('Link copied to clipboard');
      } else {
        showToast('Unable to copy link');
      }
    });

    // Print / Export A4 PDF from overview header
    btnOverviewPrint?.addEventListener('click', () => {
      window.print();
    });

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

  // Print / Save A4 PDF
  btnPrint?.addEventListener('click', () => {
    window.print();
  });

  // Keyboard Navigation & Zoom Shortcuts
  document.addEventListener('keydown', (event) => {
    if (tocDialog?.open) return;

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
