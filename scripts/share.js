import { syncViewHash } from './url-state.js';

export function initShare(map, { getBasemap, getActiveLayers }) {
  const shareBtn = document.getElementById('share-btn');
  const dialog = document.getElementById('share-dialog');
  const closeBtn = document.getElementById('share-close');
  const urlInput = document.getElementById('share-url-input');
  const summaryEl = document.getElementById('share-summary');
  const copyBtn = document.getElementById('share-copy-btn');
  const feedbackEl = document.getElementById('share-feedback');

  let resetTimer = null;

  function setCopyButtonState(copied) {
    if (!copyBtn) return;
    const icon = copyBtn.querySelector('i');
    const label = copyBtn.querySelector('span');
    if (icon) icon.className = copied ? 'fa-solid fa-check' : 'fa-solid fa-copy';
    if (label) label.textContent = copied ? 'Copied!' : 'Copy share link';
  }

  async function copyShareUrl() {
    if (!urlInput) return;
    const url = urlInput.value;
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
      urlInput.focus();
      urlInput.select();
      copied = document.execCommand('copy');
    }

    if (copied) {
      setCopyButtonState(true);
      if (feedbackEl) feedbackEl.textContent = 'Link copied to clipboard.';
      clearTimeout(resetTimer);
      resetTimer = setTimeout(() => setCopyButtonState(false), 2000);
    } else if (feedbackEl) {
      urlInput.focus();
      urlInput.select();
      feedbackEl.textContent = 'Press Ctrl/Cmd+C to copy the selected link.';
    }
  }

  shareBtn?.addEventListener('click', () => {
    if (!dialog) return;
    syncViewHash(map);

    const activeCount = getActiveLayers().length;
    const layerSummary = activeCount === 0
      ? 'No active layers'
      : `${activeCount} active layer${activeCount === 1 ? '' : 's'}`;

    if (summaryEl) {
      summaryEl.textContent = `Basemap: ${getBasemap()} · ${layerSummary} · Zoom ${map.getZoom().toFixed(1)}`;
    }
    if (urlInput) urlInput.value = location.href;
    if (feedbackEl) feedbackEl.textContent = '';
    setCopyButtonState(false);

    dialog.showModal();
    urlInput?.focus();
    urlInput?.select();
  });

  urlInput?.addEventListener('focus', () => urlInput.select());
  urlInput?.addEventListener('click', () => urlInput.select());
  copyBtn?.addEventListener('click', copyShareUrl);
  closeBtn?.addEventListener('click', () => dialog?.close());
  dialog?.addEventListener('click', (e) => {
    if (e.target === dialog) dialog.close();
  });
  dialog?.addEventListener('close', () => {
    clearTimeout(resetTimer);
    setCopyButtonState(false);
  });
}
