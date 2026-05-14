/**
 * RIZOMA — script.js
 * Plataforma Educativa com CRUD de Anotações
 * Armazenamento: localStorage
 * Eventos: onload, onsubmit, onclick
 */

/* ======================
   ESTADO GLOBAL
====================== */
const STORAGE_KEY = 'rizoma_notes';
let notes = [];

/* ======================
   INICIALIZAÇÃO (onload)
====================== */
function init() {
  loadNotes();
  renderNotes();
  updateCounters();
  setupHamburger();
}

/* ======================
   LOCAL STORAGE
====================== */
function loadNotes() {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    notes = stored ? JSON.parse(stored) : [];
  } catch (e) {
    console.error('Erro ao carregar anotações:', e);
    notes = [];
  }
}

function persistNotes() {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(notes));
  } catch (e) {
    console.error('Erro ao salvar anotações:', e);
  }
}

/* ======================
   CREATE — Salvar nota
====================== */
function saveNote(event) {
  event.preventDefault();

  const titleInput = document.querySelector('#noteTitleInput');
  const textInput  = document.querySelector('#noteTextInput');

  const title = titleInput.value.trim();
  const text  = textInput.value.trim();

  // Validação de campo vazio
  if (!text) {
    showToast('⚠️ Escreva algo antes de salvar!');
    textInput.focus();
    textInput.classList.add('input-error');
    setTimeout(() => textInput.classList.remove('input-error'), 1800);
    return;
  }

  const newNote = {
    id:    generateId(),
    title: title || 'Sem título',
    text:  text,
    date:  formatDate(new Date()),
  };

  notes.unshift(newNote); // mais recente no topo
  persistNotes();
  renderNotes();
  updateCounters();

  // Limpar campos
  titleInput.value = '';
  textInput.value  = '';
  titleInput.focus();

  showToast('✅ Anotação salva com sucesso!');
}

/* ======================
   READ — Renderizar notas
====================== */
function renderNotes() {
  const list  = document.querySelector('#notesList');
  const empty = document.querySelector('#notesEmpty');

  // Limpar lista (mantendo o elemento vazio)
  const existingItems = list.querySelectorAll('.note-item');
  existingItems.forEach(item => item.remove());

  if (notes.length === 0) {
    empty.style.display = 'flex';
    return;
  }

  empty.style.display = 'none';

  notes.forEach(note => {
    const item = createNoteElement(note);
    list.appendChild(item);
  });
}

function createNoteElement(note) {
  const item = document.createElement('div');
  item.classList.add('note-item');
  item.setAttribute('data-id', note.id);

  // Header com título e ações
  const header = document.createElement('div');
  header.classList.add('note-item-header');

  const titleEl = document.createElement('span');
  titleEl.classList.add('note-item-title');
  titleEl.textContent = note.title;

  // Botões de ação
  const actions = document.createElement('div');
  actions.classList.add('note-item-actions');

  const editBtn = document.createElement('button');
  editBtn.classList.add('note-btn', 'edit');
  editBtn.setAttribute('aria-label', 'Editar anotação');
  editBtn.title = 'Editar';
  editBtn.innerHTML = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
      <path d="M11 4H4a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h14a2 2 0 0 0 2-2v-7"/>
      <path d="M18.5 2.5a2.121 2.121 0 0 1 3 3L12 15l-4 1 1-4 9.5-9.5z"/>
    </svg>`;
  editBtn.addEventListener('click', () => editNote(note.id));

  const deleteBtn = document.createElement('button');
  deleteBtn.classList.add('note-btn', 'delete');
  deleteBtn.setAttribute('aria-label', 'Excluir anotação');
  deleteBtn.title = 'Excluir';
  deleteBtn.innerHTML = `
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5">
      <polyline points="3 6 5 6 21 6"/>
      <path d="M19 6l-1 14a2 2 0 0 1-2 2H8a2 2 0 0 1-2-2L5 6"/>
      <path d="M10 11v6M14 11v6"/>
      <path d="M9 6V4a1 1 0 0 1 1-1h4a1 1 0 0 1 1 1v2"/>
    </svg>`;
  deleteBtn.addEventListener('click', () => deleteNote(note.id));

  actions.appendChild(editBtn);
  actions.appendChild(deleteBtn);
  header.appendChild(titleEl);
  header.appendChild(actions);

  // Texto da anotação
  const textEl = document.createElement('p');
  textEl.classList.add('note-item-text');
  textEl.textContent = note.text;

  // Data
  const dateEl = document.createElement('span');
  dateEl.classList.add('note-item-date');
  dateEl.textContent = note.date;

  item.appendChild(header);
  item.appendChild(textEl);
  item.appendChild(dateEl);

  return item;
}

/* ======================
   UPDATE — Editar nota
====================== */
function editNote(id) {
  const note = notes.find(n => n.id === id);
  if (!note) return;

  // Usar prompt nativo conforme requisito
  const newTitle = prompt('Editar título:', note.title);
  if (newTitle === null) return; // cancelou

  const newText = prompt('Editar anotação:', note.text);
  if (newText === null) return; // cancelou

  if (!newText.trim()) {
    showToast('⚠️ A anotação não pode ser vazia!');
    return;
  }

  // Atualizar no array
  const index = notes.findIndex(n => n.id === id);
  notes[index] = {
    ...note,
    title: newTitle.trim() || 'Sem título',
    text:  newText.trim(),
    date:  note.date + ' (editado)',
  };

  persistNotes();
  renderNotes();
  updateCounters();
  showToast('✏️ Anotação atualizada!');
}

/* ======================
   DELETE — Excluir nota
====================== */
function deleteNote(id) {
  const confirmed = confirm('Deseja excluir esta anotação?');
  if (!confirmed) return;

  notes = notes.filter(n => n.id !== id);

  // Animação de saída antes de re-renderizar
  const item = document.querySelector(`[data-id="${id}"]`);
  if (item) {
    item.style.transition = 'opacity 0.2s, transform 0.2s';
    item.style.opacity    = '0';
    item.style.transform  = 'translateX(-10px)';
    setTimeout(() => {
      persistNotes();
      renderNotes();
      updateCounters();
    }, 200);
  } else {
    persistNotes();
    renderNotes();
    updateCounters();
  }

  showToast('🗑️ Anotação excluída!');
}

/* ======================
   COUNTERS
====================== */
function updateCounters() {
  const count      = notes.length;
  const badge      = document.querySelector('#notesBadge');
  const statsCount = document.querySelector('#notesCount');

  if (badge)      badge.textContent      = count;
  if (statsCount) statsCount.textContent = count;
}

/* ======================
   HAMBURGER MENU
====================== */
function setupHamburger() {
  const hamburger = document.querySelector('#hamburger');
  const mobileNav = document.querySelector('#mobileNav');

  if (!hamburger || !mobileNav) return;

  hamburger.addEventListener('click', () => {
    mobileNav.classList.toggle('open');
    const isOpen = mobileNav.classList.contains('open');
    hamburger.setAttribute('aria-expanded', isOpen);
  });

  // Fechar ao clicar em link
  mobileNav.querySelectorAll('.nav-link').forEach(link => {
    link.addEventListener('click', () => {
      mobileNav.classList.remove('open');
    });
  });
}

/* ======================
   TOAST NOTIFICATION
====================== */
let toastTimer = null;

function showToast(message) {
  const toast = document.querySelector('#toast');
  if (!toast) return;

  toast.textContent = message;
  toast.classList.add('show');

  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => {
    toast.classList.remove('show');
  }, 2800);
}

/* ======================
   UTILS
====================== */
function generateId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
}

function formatDate(date) {
  return date.toLocaleDateString('pt-BR', {
    day:    '2-digit',
    month:  '2-digit',
    year:   'numeric',
    hour:   '2-digit',
    minute: '2-digit',
  });
}

/* ======================
   INPUT ERROR STYLE
   (injetado dinamicamente)
====================== */
(function addErrorStyle() {
  const style = document.createElement('style');
  style.textContent = `
    .input-error {
      border-color: #b43c3c !important;
      box-shadow: 0 0 0 3px rgba(180,60,60,0.12) !important;
      animation: shake 0.35s ease;
    }
    @keyframes shake {
      0%,100% { transform: translateX(0); }
      20%,60%  { transform: translateX(-5px); }
      40%,80%  { transform: translateX(5px); }
    }
  `;
  document.head.appendChild(style);
})();