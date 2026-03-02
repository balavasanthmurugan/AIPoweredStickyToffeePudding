'use strict';

const STORAGE_KEY = 'stp_ratings';

const RATING_LABELS = ['', 'Disappointing', 'Decent', 'Good', 'Great', 'Outstanding!'];

// ── Data helpers ──────────────────────────────────────────────────────────────

function loadRatings() {
  try { return JSON.parse(localStorage.getItem(STORAGE_KEY)) || []; }
  catch { return []; }
}

function saveRatings(ratings) {
  localStorage.setItem(STORAGE_KEY, JSON.stringify(ratings));
}

// ── Star widget ───────────────────────────────────────────────────────────────

function initStars(container, labelEl) {
  let selected = 0;

  const stars = Array.from(container.querySelectorAll('.star'));

  function paint(hovered) {
    stars.forEach(s => {
      const v = parseInt(s.dataset.value, 10);
      s.classList.toggle('active', v <= (hovered || selected));
    });
    if (labelEl) {
      labelEl.textContent = hovered
        ? RATING_LABELS[hovered]
        : (selected ? RATING_LABELS[selected] : 'Click to rate');
    }
  }

  stars.forEach(star => {
    star.addEventListener('mouseenter', () => paint(parseInt(star.dataset.value, 10)));
    star.addEventListener('mouseleave', () => paint(0));
    star.addEventListener('click', () => {
      selected = parseInt(star.dataset.value, 10);
      paint(0);
    });
  });

  return {
    getValue: () => selected,
    setValue(v) {
      selected = v;
      paint(0);
    },
    reset() {
      selected = 0;
      paint(0);
    },
  };
}

// ── Render helpers ────────────────────────────────────────────────────────────

function starsHTML(n) {
  return '★'.repeat(n) + '☆'.repeat(5 - n);
}

function criterionBadge(label, value) {
  if (!value) return '';
  return `<span class="criterion">${label}: ${value}/5</span>`;
}

function formatDate(iso) {
  if (!iso) return '';
  const [y, m, d] = iso.split('-');
  return new Date(+y, +m - 1, +d).toLocaleDateString(undefined, {
    year: 'numeric', month: 'short', day: 'numeric',
  });
}

function renderItem(rating) {
  const li = document.createElement('li');
  li.className = 'rating-item';
  li.dataset.id = rating.id;

  li.innerHTML = `
    <div>
      <div class="item-header">
        <span class="item-name">${escHtml(rating.name)}</span>
        <span class="item-stars">${starsHTML(rating.stars)}</span>
        ${rating.date ? `<span class="item-date">${formatDate(rating.date)}</span>` : ''}
      </div>
      <div class="item-criteria">
        ${criterionBadge('Stickiness', rating.stickiness)}
        ${criterionBadge('Sauce', rating.sauce)}
        ${criterionBadge('Sponge', rating.sponge)}
      </div>
      ${rating.notes ? `<p class="item-notes">"${escHtml(rating.notes)}"</p>` : ''}
    </div>
    <div class="item-actions">
      <button class="btn-icon edit-btn" title="Edit" aria-label="Edit ${escHtml(rating.name)}">✏️</button>
      <button class="btn-icon danger delete-btn" title="Delete" aria-label="Delete ${escHtml(rating.name)}">🗑️</button>
    </div>
  `;

  li.querySelector('.edit-btn').addEventListener('click', () => openEdit(rating.id));
  li.querySelector('.delete-btn').addEventListener('click', () => deleteRating(rating.id));

  return li;
}

function escHtml(str) {
  return String(str)
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// ── UI update ─────────────────────────────────────────────────────────────────

function sortedRatings(ratings, order) {
  const copy = [...ratings];
  if (order === 'oldest')  return copy.sort((a, b) => a.id - b.id);
  if (order === 'highest') return copy.sort((a, b) => b.stars - a.stars);
  if (order === 'lowest')  return copy.sort((a, b) => a.stars - b.stars);
  return copy.sort((a, b) => b.id - a.id); // newest
}

function refreshUI() {
  const ratings = loadRatings();
  const isEmpty = ratings.length === 0;

  emptyState.hidden = !isEmpty;
  statsBar.hidden = isEmpty;
  ratingsSection.hidden = isEmpty;

  if (isEmpty) return;

  // Stats
  const avg = ratings.reduce((s, r) => s + r.stars, 0) / ratings.length;
  statCount.textContent = ratings.length;
  statAvg.textContent = avg.toFixed(1);
  const best = ratings.reduce((b, r) => r.stars > b.stars ? r : b, ratings[0]);
  statBest.textContent = best.name.length > 18 ? best.name.slice(0, 16) + '…' : best.name;

  // List
  const sorted = sortedRatings(ratings, sortSelect.value);
  ratingsList.innerHTML = '';
  sorted.forEach(r => ratingsList.appendChild(renderItem(r)));
}

// ── Add form ──────────────────────────────────────────────────────────────────

const ratingForm   = document.getElementById('rating-form');
const nameInput    = document.getElementById('pudding-name');
const dateInput    = document.getElementById('pudding-date');
const notesInput   = document.getElementById('notes');
const stickinessEl = document.getElementById('stickiness');
const sauceEl      = document.getElementById('sauce');
const spongeEl     = document.getElementById('sponge');
const sortSelect   = document.getElementById('sort-select');

const emptyState    = document.getElementById('empty-state');
const statsBar      = document.getElementById('stats-bar');
const ratingsSection = document.getElementById('ratings-section');
const ratingsList   = document.getElementById('ratings-list');
const statCount     = document.getElementById('stat-count');
const statAvg       = document.getElementById('stat-avg');
const statBest      = document.getElementById('stat-best');

const starWidget = initStars(
  document.getElementById('star-input'),
  document.getElementById('rating-label'),
);

// Default date to today
dateInput.value = new Date().toISOString().slice(0, 10);

ratingForm.addEventListener('submit', e => {
  e.preventDefault();

  const stars = starWidget.getValue();
  if (!stars) { alert('Please choose a star rating.'); return; }

  const rating = {
    id:         Date.now(),
    name:       nameInput.value.trim(),
    date:       dateInput.value,
    stars,
    stickiness: stickinessEl.value,
    sauce:      sauceEl.value,
    sponge:     spongeEl.value,
    notes:      notesInput.value.trim(),
  };

  const ratings = loadRatings();
  ratings.push(rating);
  saveRatings(ratings);
  refreshUI();

  // Reset form
  ratingForm.reset();
  starWidget.reset();
  dateInput.value = new Date().toISOString().slice(0, 10);
});

// ── Sort ──────────────────────────────────────────────────────────────────────

sortSelect.addEventListener('change', refreshUI);

// ── Delete ────────────────────────────────────────────────────────────────────

function deleteRating(id) {
  if (!confirm('Delete this rating?')) return;
  const ratings = loadRatings().filter(r => r.id !== id);
  saveRatings(ratings);
  refreshUI();
}

// ── Edit modal ────────────────────────────────────────────────────────────────

const modalOverlay = document.getElementById('modal-overlay');
const editForm     = document.getElementById('edit-form');
const editId       = document.getElementById('edit-id');
const editName     = document.getElementById('edit-name');
const editDate     = document.getElementById('edit-date');
const editNotes    = document.getElementById('edit-notes');
const editStick    = document.getElementById('edit-stickiness');
const editSauce    = document.getElementById('edit-sauce');
const editSponge   = document.getElementById('edit-sponge');
const cancelEdit   = document.getElementById('cancel-edit');

const editStarWidget = initStars(
  document.getElementById('edit-star-input'),
  document.getElementById('edit-rating-label'),
);

function openEdit(id) {
  const rating = loadRatings().find(r => r.id === id);
  if (!rating) return;

  editId.value   = id;
  editName.value = rating.name;
  editDate.value = rating.date || '';
  editNotes.value = rating.notes || '';
  editStick.value = rating.stickiness || '';
  editSauce.value = rating.sauce || '';
  editSponge.value = rating.sponge || '';
  editStarWidget.setValue(rating.stars);

  modalOverlay.hidden = false;
}

function closeModal() {
  modalOverlay.hidden = true;
  editForm.reset();
  editStarWidget.reset();
}

cancelEdit.addEventListener('click', closeModal);
modalOverlay.addEventListener('click', e => {
  if (e.target === modalOverlay) closeModal();
});
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && !modalOverlay.hidden) closeModal();
});

editForm.addEventListener('submit', e => {
  e.preventDefault();

  const stars = editStarWidget.getValue();
  if (!stars) { alert('Please choose a star rating.'); return; }

  const id = parseInt(editId.value, 10);
  const ratings = loadRatings().map(r => {
    if (r.id !== id) return r;
    return {
      ...r,
      name:       editName.value.trim(),
      date:       editDate.value,
      stars,
      stickiness: editStick.value,
      sauce:      editSauce.value,
      sponge:     editSponge.value,
      notes:      editNotes.value.trim(),
    };
  });

  saveRatings(ratings);
  closeModal();
  refreshUI();
});

// ── Init ──────────────────────────────────────────────────────────────────────

refreshUI();
