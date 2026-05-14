/* =====================================================
   RIZOMA — METAS FINANCEIRAS | script.js
   CRUD completo com localStorage
   ===================================================== */

// ===================== ESTADO =====================
let metas = JSON.parse(localStorage.getItem('rizoma_metas') || '[]');
let filtroAtivo = 'todas';
let emojiSelecionado = '🎯';
let editEmojiSelecionado = '🎯';

// ===================== UTILS =====================
function gerarId() {
  return Date.now().toString(36) + Math.random().toString(36).slice(2);
}

function salvar() {
  localStorage.setItem('rizoma_metas', JSON.stringify(metas));
}

function formatarMoeda(valor) {
  return valor.toLocaleString('pt-BR', { style: 'currency', currency: 'BRL' });
}

function formatarData(dataStr) {
  if (!dataStr) return '—';
  const [ano, mes, dia] = dataStr.split('-');
  return `${dia}/${mes}/${ano}`;
}

function calcularDiasRestantes(dataStr) {
  if (!dataStr) return null;
  const hoje = new Date();
  hoje.setHours(0, 0, 0, 0);
  const alvo = new Date(dataStr + 'T00:00:00');
  const diff = Math.ceil((alvo - hoje) / (1000 * 60 * 60 * 24));
  return diff;
}

function mostrarMsg(tipo, texto) {
  const el = document.getElementById('formMsg');
  el.className = 'form-msg ' + tipo;
  el.textContent = texto;
  setTimeout(() => { el.className = 'form-msg'; el.textContent = ''; }, 3000);
}

// ===================== EMOJI PICKER =====================
function initEmojiPicker(containerId, onSelect) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.querySelectorAll('.emoji-opt').forEach(opt => {
    opt.addEventListener('click', () => {
      container.querySelectorAll('.emoji-opt').forEach(o => o.classList.remove('selected'));
      opt.classList.add('selected');
      onSelect(opt.dataset.emoji);
    });
  });
}

function setEmojiPickerValue(containerId, emoji) {
  const container = document.getElementById(containerId);
  if (!container) return;
  container.querySelectorAll('.emoji-opt').forEach(opt => {
    opt.classList.toggle('selected', opt.dataset.emoji === emoji);
  });
}

// ===================== CRIAR META =====================
function criarMeta() {
  const nome      = document.getElementById('inputNome').value.trim();
  const valorAlvo = parseFloat(document.getElementById('inputValorAlvo').value);
  const data      = document.getElementById('inputData').value;

  if (!nome) { mostrarMsg('erro', 'Informe o nome da meta.'); return; }
  if (!valorAlvo || valorAlvo <= 0) { mostrarMsg('erro', 'Informe um valor alvo válido.'); return; }

  const novaMeta = {
    id: gerarId(),
    nome,
    valorAlvo,
    valorAtual: 0,
    dataObjetivo: data || null,
    emoji: emojiSelecionado,
    criadaEm: new Date().toISOString()
  };

  metas.unshift(novaMeta);
  salvar();
  renderizarLista();
  atualizarResumo();
  mostrarMsg('ok', 'Meta criada com sucesso!');
  limparForm();
}

// ===================== LIMPAR FORM =====================
function limparForm() {
  document.getElementById('inputNome').value = '';
  document.getElementById('inputValorAlvo').value = '';
  document.getElementById('inputData').value = '';
  emojiSelecionado = '🎯';
  setEmojiPickerValue('emojiPicker', '🎯');
}

// ===================== RENDERIZAR LISTA =====================
function renderizarLista() {
  const container = document.getElementById('listaMetas');
  const emptyState = document.getElementById('emptyState');
  const listFooter = document.getElementById('listFooter');

  let filtradas = metas;
  if (filtroAtivo === 'em-andamento') {
    filtradas = metas.filter(m => m.valorAtual < m.valorAlvo);
  } else if (filtroAtivo === 'concluidas') {
    filtradas = metas.filter(m => m.valorAtual >= m.valorAlvo);
  }

  // Limpa apenas os itens, mantém emptyState
  container.querySelectorAll('.meta-item').forEach(el => el.remove());

  if (filtradas.length === 0) {
    emptyState.style.display = 'block';
    listFooter.style.display = 'none';
    return;
  }

  emptyState.style.display = 'none';

  filtradas.forEach(meta => {
    const pct = Math.min(100, Math.round((meta.valorAtual / meta.valorAlvo) * 100));
    const concluida = meta.valorAtual >= meta.valorAlvo;
    const dias = calcularDiasRestantes(meta.dataObjetivo);

    let diasTxt = '';
    if (dias !== null) {
      if (dias > 0) diasTxt = `• ${dias} dias restantes`;
      else if (dias === 0) diasTxt = '• Vence hoje!';
      else diasTxt = '• Prazo encerrado';
    }

    const item = document.createElement('div');
    item.className = 'meta-item';
    item.dataset.id = meta.id;

    item.innerHTML = `
      <div class="meta-thumb">${meta.emoji || '🎯'}</div>
      <div class="meta-body">
        <div class="d-flex align-items-center gap-2">
          <div class="meta-nome">${escapeHtml(meta.nome)}</div>
          ${concluida ? '<span class="meta-badge-concluida">✓ Concluída</span>' : ''}
        </div>
        <div class="meta-info">
          Alvo: <span>${formatarMoeda(meta.valorAlvo)}</span>
          &nbsp;·&nbsp; Economizado: <span>${formatarMoeda(meta.valorAtual)}</span>
          ${meta.dataObjetivo ? `&nbsp;·&nbsp; ${formatarData(meta.dataObjetivo)} ${diasTxt}` : ''}
        </div>
        <div class="meta-progress-wrap">
          <div class="meta-progress-bar-bg">
            <div class="meta-progress-bar-fill ${concluida ? 'completa' : ''}"
                 style="width:${pct}%"></div>
          </div>
          <div class="meta-progress-pct">${pct}%</div>
          <button class="meta-btn-progresso" onclick="abrirModalProgresso('${meta.id}')">
            + Atualizar
          </button>
        </div>
      </div>
      <div class="meta-actions">
        <button class="act-btn act-edit" title="Editar" onclick="abrirModalEditar('${meta.id}')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"
                  stroke="${meta.valorAtual >= meta.valorAlvo ? '#5ecf5e' : '#F2D98A'}"
                  stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
            <path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"
                  stroke="${meta.valorAtual >= meta.valorAlvo ? '#5ecf5e' : '#F2D98A'}"
                  stroke-width="1.5" stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
        <button class="act-btn act-del" title="Excluir" onclick="abrirModalExcluir('${meta.id}')">
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none">
            <path d="M3 6h18M8 6V4h8v2M19 6l-1 14H6L5 6"
                  stroke="rgba(255,255,255,0.6)" stroke-width="1.5"
                  stroke-linecap="round" stroke-linejoin="round"/>
          </svg>
        </button>
      </div>
    `;

    container.appendChild(item);
  });

  // Rodapé com total economizado
  const totalEconomizado = filtradas.reduce((s, m) => s + m.valorAtual, 0);
  const totalAlvo = filtradas.reduce((s, m) => s + m.valorAlvo, 0);
  document.getElementById('listFooterLabel').textContent =
    `Total economizado — ${filtradas.length} meta${filtradas.length > 1 ? 's' : ''} de ${formatarMoeda(totalAlvo)} alvo`;
  document.getElementById('listFooterValue').textContent = formatarMoeda(totalEconomizado);
  listFooter.style.display = 'flex';
}

function escapeHtml(str) {
  const d = document.createElement('div');
  d.textContent = str;
  return d.innerHTML;
}

// ===================== RESUMO =====================
function atualizarResumo() {
  const total     = metas.reduce((s, m) => s + m.valorAlvo, 0);
  const econ      = metas.reduce((s, m) => s + m.valorAtual, 0);
  const concl     = metas.filter(m => m.valorAtual >= m.valorAlvo).length;
  const progMedia = metas.length
    ? Math.round(metas.reduce((s, m) => s + Math.min(100, (m.valorAtual / m.valorAlvo) * 100), 0) / metas.length)
    : 0;

  document.getElementById('sumTotal').textContent = formatarMoeda(total);
  document.getElementById('sumTotalSub').textContent = `${metas.length} meta${metas.length !== 1 ? 's' : ''} criada${metas.length !== 1 ? 's' : ''}`;

  document.getElementById('sumEconomizado').textContent = formatarMoeda(econ);
  document.getElementById('sumEconSub').textContent = 'valor acumulado';

  document.getElementById('sumConcluidas').textContent = concl;
  document.getElementById('sumConclSub').textContent = `de ${metas.length} no total`;

  document.getElementById('sumProgresso').textContent = `${progMedia}%`;
  document.getElementById('sumProgSub').textContent = 'média de progresso';
  document.getElementById('sumProgressBar').style.width = `${progMedia}%`;
}

// ===================== MODAL PROGRESSO =====================
function abrirModalProgresso(id) {
  const meta = metas.find(m => m.id === id);
  if (!meta) return;
  document.getElementById('modalMetaId').value = id;
  document.getElementById('modalValorAtualInput').value = meta.valorAtual || '';
  new bootstrap.Modal(document.getElementById('modalValorAtual')).show();
}

document.getElementById('btnSalvarValorAtual').addEventListener('click', () => {
  const id    = document.getElementById('modalMetaId').value;
  const valor = parseFloat(document.getElementById('modalValorAtualInput').value);
  const idx   = metas.findIndex(m => m.id === id);
  if (idx === -1 || isNaN(valor) || valor < 0) return;

  metas[idx].valorAtual = valor;
  salvar();
  renderizarLista();
  atualizarResumo();
  bootstrap.Modal.getInstance(document.getElementById('modalValorAtual')).hide();
});

// ===================== MODAL EDITAR =====================
function abrirModalEditar(id) {
  const meta = metas.find(m => m.id === id);
  if (!meta) return;
  document.getElementById('editId').value         = id;
  document.getElementById('editNome').value       = meta.nome;
  document.getElementById('editValorAlvo').value  = meta.valorAlvo;
  document.getElementById('editDataObjetivo').value = meta.dataObjetivo || '';
  editEmojiSelecionado = meta.emoji || '🎯';
  setEmojiPickerValue('editEmojiPicker', editEmojiSelecionado);
  new bootstrap.Modal(document.getElementById('modalEditar')).show();
}

document.getElementById('btnSalvarEdicao').addEventListener('click', () => {
  const id    = document.getElementById('editId').value;
  const nome  = document.getElementById('editNome').value.trim();
  const valor = parseFloat(document.getElementById('editValorAlvo').value);
  const data  = document.getElementById('editDataObjetivo').value;
  const idx   = metas.findIndex(m => m.id === id);
  if (idx === -1 || !nome || !valor || valor <= 0) return;

  metas[idx].nome         = nome;
  metas[idx].valorAlvo    = valor;
  metas[idx].dataObjetivo = data || null;
  metas[idx].emoji        = editEmojiSelecionado;
  salvar();
  renderizarLista();
  atualizarResumo();
  bootstrap.Modal.getInstance(document.getElementById('modalEditar')).hide();
});

// ===================== MODAL EXCLUIR =====================
function abrirModalExcluir(id) {
  const meta = metas.find(m => m.id === id);
  if (!meta) return;
  document.getElementById('excluirId').value   = id;
  document.getElementById('excluirNome').textContent = meta.nome;
  new bootstrap.Modal(document.getElementById('modalExcluir')).show();
}

document.getElementById('btnConfirmarExclusao').addEventListener('click', () => {
  const id  = document.getElementById('excluirId').value;
  metas     = metas.filter(m => m.id !== id);
  salvar();
  renderizarLista();
  atualizarResumo();
  bootstrap.Modal.getInstance(document.getElementById('modalExcluir')).hide();
});

// ===================== FILTROS =====================
document.querySelectorAll('.filter-btn').forEach(btn => {
  btn.addEventListener('click', () => {
    document.querySelectorAll('.filter-btn').forEach(b => b.classList.remove('active'));
    btn.classList.add('active');
    filtroAtivo = btn.dataset.filter;
    renderizarLista();
  });
});

// ===================== BINDINGS FORM =====================
document.getElementById('btnCriarMeta').addEventListener('click', criarMeta);

document.getElementById('btnLimpar').addEventListener('click', limparForm);

// Enter no form cria meta
['inputNome', 'inputValorAlvo', 'inputData'].forEach(id => {
  document.getElementById(id).addEventListener('keydown', e => {
    if (e.key === 'Enter') criarMeta();
  });
});

// ===================== INIT =====================
initEmojiPicker('emojiPicker', emoji => { emojiSelecionado = emoji; });
initEmojiPicker('editEmojiPicker', emoji => { editEmojiSelecionado = emoji; });

renderizarLista();
atualizarResumo();