/*
  ================================================================
  SEQUENCE MATCHING GAME — game.js
  ================================================================
*/


/* ─── SCORM Adapter ───────────────────────────────────────────────────────────
   This stub is silent when not inside an LMS.
   When deployed via SCORM, it detects the API automatically.
   SCORM 1.2  →  window.API        (LMSInitialize / LMSSetValue / LMSFinish)
   SCORM 2004 →  window.API_1484_11 (Initialize / SetValue / Terminate)
   ─────────────────────────────────────────────────────────────────────────── */
const scorm = {
  init() {
    try {
      if (window.API)         window.API.LMSInitialize('');
      if (window.API_1484_11) window.API_1484_11.Initialize('');
    } catch (_) {}
  },

  complete(score, maxScore) {
    try {
      const pct = maxScore ? score / maxScore : 0;
      if (window.API) {
        window.API.LMSSetValue('cmi.core.score.raw', String(score));
        window.API.LMSSetValue('cmi.core.score.min', '0');
        window.API.LMSSetValue('cmi.core.score.max', String(maxScore));
        window.API.LMSSetValue('cmi.core.lesson_status', pct >= 1 ? 'passed' : 'incomplete');
        window.API.LMSFinish('');
      }
      if (window.API_1484_11) {
        window.API_1484_11.SetValue('cmi.score.raw',   String(score));
        window.API_1484_11.SetValue('cmi.score.min',   '0');
        window.API_1484_11.SetValue('cmi.score.max',   String(maxScore));
        window.API_1484_11.SetValue('cmi.score.scaled', pct.toFixed(2));
        window.API_1484_11.SetValue('cmi.completion_status', pct >= 1 ? 'completed' : 'incomplete');
        window.API_1484_11.SetValue('cmi.success_status',    pct >= 1 ? 'passed'    : 'failed');
        window.API_1484_11.Terminate('');
      }
    } catch (_) {}
  },
};


/* ─── Game state ─────────────────────────────────────────────────────────── */
let state = {
  gameData:    null,
  items:       [],           // sorted by item.order
  placements:  {},           // { itemId: labelText | null }
  lockedItems: new Set(),    // itemIds that are permanently correct
  submitted:   false,
};


/* ─── Drag state ─────────────────────────────────────────────────────────── */
const drag = {
  active:       false,
  element:      null,
  ghost:        null,
  offsetX:      0,
  offsetY:      0,
  sourceType:   null,   // 'bank' | 'dropzone'
  sourceItemId: null,
};


/* ─── Bootstrap ──────────────────────────────────────────────────────────── */
document.addEventListener('DOMContentLoaded', () => {
  try {
    const data = loadGameData();
    state.gameData = data;
    state.items = [...data.items].sort((a, b) => a.order - b.order);
    state.placements = Object.fromEntries(state.items.map(i => [i.id, null]));

    document.title = data.meta.title || 'Matching Game';

    scorm.init();
    renderStart();
  } catch (err) {
    console.error('[game] Failed to load:', err);
    document.getElementById('game-root').innerHTML = `
      <div class="error-screen">
        <p>Could not load the game data.</p>
        <p>Make sure <code>game-data.json</code> exists and you are running a local server.<br>
           Try: <code>python3 -m http.server 8080</code></p>
        <p class="error-detail">${escHtml(err.message)}</p>
      </div>`;
  }
});


/* ─── Data loading ───────────────────────────────────────────────────────── */
function loadGameData() {
  if (!window.GAME_DATA) throw new Error('GAME_DATA not found — make sure game-data.js is loaded before game.js');
  return window.GAME_DATA;
}


/* ─── Rendering ──────────────────────────────────────────────────────────── */
function renderStart() {
  const { meta, items } = state.gameData;

  /* Render the full game board as the blurred backdrop */
  renderGame();

  /* Append the modal overlay on top */
  const overlay = document.createElement('div');
  overlay.className = 'start-overlay';
  overlay.id = 'start-overlay';
  overlay.innerHTML = `
    <div class="start-card">
      <p class="start-eyebrow">${items.length} items to match</p>
      <h1 class="start-title">${meta.title}</h1>
      ${meta.subtitle    ? `<p class="start-subtitle">${meta.subtitle}</p>`     : ''}
      ${meta.description ? `<p class="start-description">${meta.description}</p>` : ''}
      <button class="start-btn" id="start-btn">Get Started</button>
    </div>
  `;

  document.getElementById('game-root').appendChild(overlay);
  document.getElementById('start-btn').addEventListener('click', dismissStart);
}

function dismissStart() {
  const overlay = document.getElementById('start-overlay');
  if (!overlay) return;
  overlay.classList.add('start-overlay--out');
  overlay.addEventListener('transitionend', () => overlay.remove(), { once: true });
}


function renderRecap() {
  const root = document.getElementById('game-root');
  const { meta } = state.gameData;

  root.innerHTML = `
    <div class="recap-screen">
      <header class="recap-header">
        <p class="recap-eyebrow">All correct!</p>
        <h2 class="recap-title">${meta.title}</h2>
        ${meta.subtitle ? `<p class="recap-subtitle">${meta.subtitle}</p>` : ''}
      </header>

      <div class="recap-list">
        ${state.items.map((item, i) => `
          <div class="recap-item">
            <div class="recap-thumb ${item.fill === false ? 'recap-thumb--fit' : ''}" id="recap-thumb-${escHtml(item.id)}">
              <img src="${escHtml(item.image)}" alt=""
                   onerror="document.getElementById('recap-thumb-${escHtml(item.id)}').classList.add('img-error')">
              <div class="recap-thumb-placeholder">${i + 1}</div>
            </div>
            <div class="recap-body">
              <div class="recap-item-header">
                ${item.title ? `<span class="recap-item-title">${item.title}</span>` : ''}
                <span class="recap-match-label">${escHtml(item.matchLabel)}</span>
              </div>
              ${item.explanation ? `<p class="recap-explanation">${item.explanation}</p>` : ''}
            </div>
          </div>
        `).join('')}
      </div>

      <div class="recap-actions">
        <button class="reset-btn" id="recap-play-again">Play Again</button>
      </div>
    </div>
  `;

  document.getElementById('recap-play-again').addEventListener('click', () => {
    state.placements  = Object.fromEntries(state.items.map(i => [i.id, null]));
    state.lockedItems.clear();
    state.submitted   = false;
    renderStart();
  });
}


function renderGame() {
  const root = document.getElementById('game-root');
  const { meta } = state.gameData;
  const wordBankLabels = shuffle(state.items.map(i => i.matchLabel));

  root.innerHTML = `
    <header class="game-header">
      <h1 class="game-title">${meta.title}</h1>
      ${meta.subtitle ? `<p class="game-subtitle">${meta.subtitle}</p>` : ''}
    </header>

    <div class="game-layout">

      <div class="items-container" id="items-container">
        <div class="items-strip" id="items-strip">
          ${state.items.map((item, i) => renderItem(item, i, state.items.length)).join('')}
        </div>
        ${meta.instructions ? `<p class="game-instructions">${meta.instructions}</p>` : ''}
      </div>

      <aside class="word-bank" id="word-bank">
        <div class="word-bank-header">
          <span class="word-bank-label">Word Bank</span>
          <span class="word-bank-count" id="bank-count">${wordBankLabels.length} remaining</span>
        </div>
        <div class="word-bank-chips" id="word-bank-chips">
          ${wordBankLabels.map(label => renderChipHTML(label)).join('')}
        </div>
        <div class="game-controls">
          <div class="score-display" id="score-display" aria-live="polite"></div>
          <button class="submit-btn" id="submit-btn" disabled>Check Answers</button>
          <button class="reset-btn" id="reset-btn">Reset</button>
        </div>
      </aside>

    </div>
  `;

  document.getElementById('submit-btn').addEventListener('click', handleSubmit);
  document.getElementById('reset-btn').addEventListener('click', resetGame);

  /* Preserve correct placements / locked state across re-renders */
  restoreLockedState();

  setupDragDrop();
}


function renderItem(item, index, total) {
  return `
    <div class="item-wrapper">
      <div class="item-card" id="card-${escHtml(item.id)}" data-item-id="${escHtml(item.id)}">
        <div class="item-card-inner">

          <div class="item-image-wrap ${item.fill === false ? 'item-image-wrap--fit' : ''}" id="imgwrap-${escHtml(item.id)}">
            <img class="item-image"
                 src="${escHtml(item.image)}"
                 alt=""
                 onerror="document.getElementById('imgwrap-${escHtml(item.id)}').classList.add('img-error')">
            <div class="item-image-placeholder" aria-hidden="true">${index + 1}</div>
            <div class="item-step" aria-label="Step ${index + 1}">${index + 1}</div>
          </div>

          <div class="item-body">
            ${item.title ? `<h2 class="item-title">${item.title}</h2>` : ''}
            ${item.description ? `<p class="item-description">${item.description}</p>` : ''}
          </div>

          <div class="item-drop-zone"
               id="zone-${escHtml(item.id)}"
               data-drop-zone="true"
               data-item-id="${escHtml(item.id)}">
            <span class="drop-placeholder">Drop a word here</span>
          </div>

          <div class="item-explanation" id="exp-${escHtml(item.id)}" aria-live="polite"></div>

        </div>
      </div>
    </div>`;
}


function renderChipHTML(label) {
  return `<div class="chip"
               data-chip="true"
               data-label="${escAttr(label)}">${escHtml(label)}</div>`;
}


/* Re-apply locked state after a re-render (used in restoreLockedState) */
function restoreLockedState() {
  if (state.lockedItems.size === 0) return;

  state.lockedItems.forEach(itemId => {
    const item = state.items.find(i => i.id === itemId);
    if (!item) return;

    const zone = document.getElementById(`zone-${itemId}`);
    const card = document.getElementById(`card-${itemId}`);
    const expEl = document.getElementById(`exp-${itemId}`);

    /* Remove the label from word bank (if it snuck back in) */
    document.querySelectorAll(`#word-bank-chips [data-label="${escAttr(item.matchLabel)}"]`)
      .forEach(el => el.remove());

    /* Place chip in zone */
    zone.innerHTML = renderChipHTML(item.matchLabel);
    const chip = zone.querySelector('.chip');
    chip.dataset.locked = 'true';
    chip.classList.add('chip--correct');

    zone.classList.add('drop-zone--filled');
    zone.dataset.locked = 'true';

    card.classList.add('card--correct');
    card.classList.remove('card--incorrect');

    /* Badge */
    if (!card.querySelector('.correct-badge')) {
      const badge = document.createElement('div');
      badge.className = 'correct-badge';
      badge.setAttribute('aria-hidden', 'true');
      badge.textContent = '✓';
      card.querySelector('.item-card-inner').prepend(badge);
    }

    /* Explanation */
    expEl.innerHTML = `<p class="explanation-text">${item.explanation}</p>`;
    expEl.classList.add('explanation--visible');
  });

  updateBankCount();
}


/* ─── Drag & Drop ────────────────────────────────────────────────────────── */
function setupDragDrop() {
  const root = document.getElementById('game-root');
  root.addEventListener('pointerdown', onPointerDown);
  root.addEventListener('click', e => {
    const btn = e.target.closest('.drop-zone-clear');
    if (!btn) return;
    const zone = btn.closest('[data-drop-zone]');
    if (!zone || zone.dataset.locked) return;
    const chip = zone.querySelector('[data-chip]');
    if (chip) returnToBank(chip);
  });
}


function onPointerDown(e) {
  if (state.submitted) return;

  const chip = e.target.closest('[data-chip]');
  if (!chip || chip.dataset.locked) return;

  e.preventDefault();
  e.stopPropagation();

  const rect = chip.getBoundingClientRect();
  drag.element     = chip;
  drag.active      = true;
  drag.offsetX     = e.clientX - rect.left;
  drag.offsetY     = e.clientY - rect.top;

  const sourceZone = chip.closest('[data-drop-zone]');
  if (sourceZone) {
    drag.sourceType   = 'dropzone';
    drag.sourceItemId = sourceZone.dataset.itemId;
  } else {
    drag.sourceType   = 'bank';
    drag.sourceItemId = null;
  }

  /* Ghost element that follows the cursor */
  drag.ghost = chip.cloneNode(true);
  Object.assign(drag.ghost.style, {
    position:   'fixed',
    left:       rect.left + 'px',
    top:        rect.top  + 'px',
    width:      rect.width  + 'px',
    height:     rect.height + 'px',
    pointerEvents: 'none',
    zIndex:     '9999',
    margin:     '0',
    transition: 'none',
  });
  drag.ghost.classList.add('chip--ghost');
  document.body.appendChild(drag.ghost);

  chip.classList.add('chip--dragging');
  chip.style.touchAction = 'none';

  document.addEventListener('pointermove',   onPointerMove);
  document.addEventListener('pointerup',     onPointerUp);
  document.addEventListener('pointercancel', onPointerCancel);
}


function onPointerMove(e) {
  if (!drag.active || !drag.ghost) return;

  drag.ghost.style.left = (e.clientX - drag.offsetX) + 'px';
  drag.ghost.style.top  = (e.clientY - drag.offsetY) + 'px';

  /* Highlight drop zone under cursor */
  document.querySelectorAll('[data-drop-zone]')
    .forEach(z => z.classList.remove('drop-zone--hover'));

  const zone = getDropZoneAt(e.clientX, e.clientY);
  if (zone && !zone.dataset.locked) zone.classList.add('drop-zone--hover');
}


function onPointerUp(e) {
  if (!drag.active) return;

  /* Capture refs before cleanup() nulls drag.element */
  const element      = drag.element;
  const sourceType   = drag.sourceType;
  const sourceItemId = drag.sourceItemId;

  const dropZone = getDropZoneAt(e.clientX, e.clientY);

  cleanup();

  if (dropZone && !dropZone.dataset.locked) {
    const targetItemId = dropZone.dataset.itemId;

    /* Evict any chip already in the target zone */
    const occupant = dropZone.querySelector('[data-chip]');
    if (occupant && occupant !== element) {
      returnToBank(occupant);
    }

    /* Clear source drop zone if chip came from one */
    if (sourceType === 'dropzone' && sourceItemId) {
      const sourceZone = document.getElementById(`zone-${sourceItemId}`);
      if (sourceZone && sourceZone !== dropZone) {
        sourceZone.classList.remove('drop-zone--filled');
        state.placements[sourceItemId] = null;
        ensurePlaceholder(sourceZone);
        sourceZone.querySelector('.drop-zone-clear')?.remove();
      }
    }

    /* Place chip */
    removePlaceholder(dropZone);
    dropZone.appendChild(element);
    dropZone.classList.add('drop-zone--filled');
    state.placements[targetItemId] = element.dataset.label;
    addClearButton(dropZone);

  }
  /* No valid target — chip stays wherever it was, nothing changes */

  document.querySelectorAll('[data-drop-zone]')
    .forEach(z => z.classList.remove('drop-zone--hover'));

  updateBankCount();
  removeDragListeners();
}


function onPointerCancel() {
  if (!drag.active) return;
  cleanup();
  removeDragListeners();
}


function cleanup() {
  drag.ghost?.remove();
  drag.ghost = null;

  if (drag.element) {
    drag.element.classList.remove('chip--dragging');
    drag.element.style.touchAction = '';
    drag.element = null;
  }

  drag.active = false;
}


function removeDragListeners() {
  document.removeEventListener('pointermove',   onPointerMove);
  document.removeEventListener('pointerup',     onPointerUp);
  document.removeEventListener('pointercancel', onPointerCancel);
}


/* Returns the drop zone element at the given viewport coordinates,
   temporarily hiding the ghost and dragging element to look through them. */
function getDropZoneAt(x, y) {
  if (drag.ghost)   drag.ghost.style.display   = 'none';
  if (drag.element) drag.element.style.display = 'none';

  const el = document.elementFromPoint(x, y);

  if (drag.ghost)   drag.ghost.style.display   = '';
  if (drag.element) drag.element.style.display = '';

  return el?.closest('[data-drop-zone]') ?? null;
}


function returnToBank(chip) {
  const zone = chip.closest('[data-drop-zone]');
  if (zone) {
    const itemId = zone.dataset.itemId;
    zone.classList.remove('drop-zone--filled');
    if (itemId) state.placements[itemId] = null;
    ensurePlaceholder(zone);
    zone.querySelector('.drop-zone-clear')?.remove();
  }
  chip.remove();
  document.getElementById('word-bank-chips').appendChild(
    makeChip(chip.dataset.label)
  );
  updateBankCount();
}


function makeChip(label) {
  const div = document.createElement('div');
  div.className    = 'chip';
  div.dataset.chip = 'true';
  div.dataset.label = label;
  div.textContent  = label;
  return div;
}


function addClearButton(zone) {
  zone.querySelector('.drop-zone-clear')?.remove();
  const btn = document.createElement('button');
  btn.className = 'drop-zone-clear';
  btn.setAttribute('aria-label', 'Remove');
  btn.textContent = '×';
  zone.appendChild(btn);
}

function ensurePlaceholder(zone) {
  if (!zone.querySelector('.drop-placeholder')) {
    const ph = document.createElement('span');
    ph.className   = 'drop-placeholder';
    ph.textContent = 'Drop a label here';
    zone.appendChild(ph);
  }
}


function removePlaceholder(zone) {
  zone.querySelector('.drop-placeholder')?.remove();
}


function updateBankCount() {
  const n = document.querySelectorAll('#word-bank-chips [data-chip]').length;
  const el = document.getElementById('bank-count');
  if (el) el.textContent = n + ' remaining';
  updateSubmitState();
}

function updateSubmitState() {
  const btn = document.getElementById('submit-btn');
  if (!btn || btn.disabled && state.submitted) return;
  const allFilled = state.items.every(
    item => state.lockedItems.has(item.id) || state.placements[item.id] !== null
  );
  btn.disabled = !allFilled;
}


/* ─── Scoring ────────────────────────────────────────────────────────────── */
function handleSubmit() {
  if (state.submitted) { renderRecap(); return; }

  const newlyCorrect = [];
  const newlyIncorrect = [];

  state.items.forEach(item => {
    if (state.lockedItems.has(item.id)) return; /* already locked, skip */

    const placed = state.placements[item.id];
    if (placed === item.matchLabel) {
      newlyCorrect.push(item);
    } else if (placed !== null) {
      newlyIncorrect.push(item);
    }
    /* null placement → no chip dropped, no feedback */
  });

  /* Apply correct results */
  newlyCorrect.forEach(item => {
    state.lockedItems.add(item.id);
    state.placements[item.id] = item.matchLabel;

    const card  = document.getElementById(`card-${item.id}`);
    const zone  = document.getElementById(`zone-${item.id}`);
    const expEl = document.getElementById(`exp-${item.id}`);
    const chip  = zone.querySelector('[data-chip]');

    card.classList.add('card--correct');
    card.classList.remove('card--incorrect');

    if (chip) {
      chip.dataset.locked = 'true';
      chip.classList.add('chip--correct');
    }

    zone.classList.add('drop-zone--filled');
    zone.dataset.locked = 'true';
    zone.querySelector('.drop-zone-clear')?.remove();

    /* Checkmark badge */
    if (!card.querySelector('.correct-badge')) {
      const badge = document.createElement('div');
      badge.className = 'correct-badge';
      badge.setAttribute('aria-hidden', 'true');
      badge.textContent = '✓';
      card.querySelector('.item-card-inner').prepend(badge);
    }

    /* Explanation */
    expEl.innerHTML = `<p class="explanation-text">${item.explanation}</p>`;
    requestAnimationFrame(() => expEl.classList.add('explanation--visible'));
  });

  /* Apply incorrect results */
  newlyIncorrect.forEach(item => {
    const card = document.getElementById(`card-${item.id}`);
    const zone = document.getElementById(`zone-${item.id}`);

    card.classList.add('card--incorrect');

    setTimeout(() => {
      card.classList.remove('card--incorrect');
      const chip = zone.querySelector('[data-chip]');
      if (chip) returnToBank(chip);
      state.placements[item.id] = null;
      updateSubmitState();
    }, 580);
  });

  /* Score */
  const total   = state.items.length;
  const correct = state.lockedItems.size;
  const scoreEl = document.getElementById('score-display');
  const btn     = document.getElementById('submit-btn');

  if (correct === total) {
    scoreEl.innerHTML = `<span class="score score--perfect">✓ All ${total} correct!</span>`;
    btn.disabled = false;
    btn.textContent = 'See Summary →';
    state.submitted = true;
    scorm.complete(correct, total);
  } else {
    scoreEl.innerHTML = `<span class="score score--partial">${correct} / ${total} correct</span>`;
    btn.textContent = 'Check Again';
  }

  updateBankCount();
}


/* ─── Reset ──────────────────────────────────────────────────────────────── */
function resetGame() {
  state.placements  = Object.fromEntries(state.items.map(i => [i.id, null]));
  state.lockedItems.clear();
  state.submitted   = false;
  renderGame();
}


/* ─── Utilities ──────────────────────────────────────────────────────────── */
function shuffle(arr) {
  const a = [...arr];
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}

/* Escape HTML special chars for safe DOM injection */
function escHtml(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g,  '&amp;')
    .replace(/</g,  '&lt;')
    .replace(/>/g,  '&gt;')
    .replace(/"/g,  '&quot;')
    .replace(/'/g,  '&#x27;');
}

/* Escape for use inside attribute values */
function escAttr(str) {
  if (str == null) return '';
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#x27;');
}
