/* ═══════════════════════════════════════
   HelpNet — admin.js (ATUALIZADO)
   Lógica do painel administrativo
   ═══════════════════════════════════════ */

// ── Sessão ──────────────────────────────────────────
const usuario = JSON.parse(localStorage.getItem('usuario') || 'null');
if (!usuario?.token || usuario.perfil !== 'admin') window.location.href = 'login.html';

const ini = usuario.nome?.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase() || '?';
document.getElementById('nomeUsuario').textContent   = usuario.nome;
document.getElementById('nomeSidebar').textContent   = usuario.nome;
document.getElementById('avatarSidebar').textContent = ini;

function sair() { localStorage.clear(); window.location.href = 'login.html'; }

// ── Helpers ─────────────────────────────────────────
function t(id, v)  { const e = document.getElementById(id); if (e) e.textContent = v || '—'; }
function fmt(d)    { return d ? new Date(d).toLocaleDateString('pt-BR') : '—'; }
function esc(x)    { const d = document.createElement('span'); d.textContent = x ?? ''; return d.innerHTML; }

function msg(tipo, texto) {
    const d = document.createElement('div');
    d.className = `alert alert-${tipo} alert-dismissible`;
    d.innerHTML = `${esc(texto)}<button class="btn-close" onclick="this.parentElement.remove()">✕</button>`;
    const c = document.getElementById('mensagem');
    c.innerHTML = '';
    c.appendChild(d);
    c.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

// ── Modais ──────────────────────────────────────────
function am(id) { document.getElementById(id).classList.add('open'); }

function fm(id) {
    document.getElementById(id).classList.remove('open');
    if (id === 'modalNovoCliente') resetModalCliente();
    if (id === 'modalNovoAtendente') resetModalAtendente();
}

function resetModalCliente() {
    clienteEditando = null;
    document.getElementById('cliSucesso').style.display  = 'none';
    document.getElementById('cliForm').style.display     = 'block';
    document.getElementById('cliFooter').style.display   = 'flex';
    document.getElementById('btnSalvarCliente').innerHTML = `<i class="bi bi-check2"></i> Cadastrar`;
}

function resetModalAtendente() {
    atendenteEditando = null;
    document.getElementById('atenSucesso').style.display    = 'none';
    document.getElementById('atenForm').style.display       = 'block';
    document.getElementById('atenFooter').style.display     = 'flex';
    document.getElementById('atenSenha').placeholder        = 'Mínimo 6 caracteres';
    document.getElementById('btnSalvarAtendente').innerHTML = `<i class="bi bi-check2"></i> Cadastrar`;
}

// Fecha modal ao clicar fora
document.querySelectorAll('.hn-modal-backdrop').forEach(m =>
    m.addEventListener('click', e => { if (e.target === m) m.classList.remove('open'); })
);

// ── Navegação ────────────────────────────────────────
const SECOES  = ['Visaogeral', 'Clientes', 'Atendentes', 'Protocolos', 'Equipamentos', 'Ordens'];
const TITULOS = {
    Visaogeral:   'Visão Geral',
    Clientes:     'Clientes',
    Atendentes:   'Atendentes',
    Protocolos:   'Protocolos',
    Equipamentos: 'Equipamentos',
    Ordens:       'Ordens de Serviço',
};

const CARREGADORES = {
    clientes:     () => carregarClientes(),
    atendentes:   () => carregarAtendentes(),
    protocolos:   () => { filtroPendentes = false; document.getElementById('subtituloProtocolos').textContent = 'Todos os protocolos de atendimento'; carregarProtocolos(); },
    equipamentos: () => carregarEquipamentos(),
    ordens:       () => carregarOrdens(),
};

function ir(nome, link) {
    const id = nome[0].toUpperCase() + nome.slice(1);
    SECOES.forEach(s => { const e = document.getElementById('secao' + s); if (e) e.style.display = 'none'; });
    const alvo = document.getElementById('secao' + id);
    if (alvo) alvo.style.display = 'block';
    document.getElementById('topbarTitle').textContent = TITULOS[id] || '';
    document.getElementById('mensagem').innerHTML = '';
    document.querySelectorAll('.sidebar-nav li').forEach(l => l.classList.remove('active'));
    if (link) link.closest('li').classList.add('active');
    CARREGADORES[nome]?.();
    return false;
}

function irTab(nome, btn) {
    document.querySelectorAll('.tab-pill').forEach(b => b.classList.remove('active'));
    btn?.classList.add('active');
    ir(nome, null);
}

// ── Maps de status ───────────────────────────────────
const SMAP = {
    fechado:    { dot: 'dot-green', badge: 'badge-green', label: 'Resolvido'  },
    em_analise: { dot: 'dot-amber', badge: 'badge-amber', label: 'Em análise' },
    aberto:     { dot: 'dot-blue',  badge: 'badge-blue',  label: 'Aberto'     },
};

const SMOS = {
    aberta:       { dot: 'dot-blue',  badge: 'badge-blue',  label: 'Aberta'        },
    andamento:    { dot: 'dot-amber', badge: 'badge-amber', label: 'Em andamento'  },
    em_andamento: { dot: 'dot-amber', badge: 'badge-amber', label: 'Em andamento'  },
    encerrada:    { dot: 'dot-green', badge: 'badge-green', label: 'Encerrada'     },
};

// ══════════════════════════════════════════════════════
// CLIENTES
// ══════════════════════════════════════════════════════
let clientes = [];
let clienteEditando = null;
let clienteAtual = null;  // Cliente atual no modal de detalhes

async function carregarClientes() {
    const div = document.getElementById('listaClientes');
    div.innerHTML = loadingHTML('bi-people');
    try {
        clientes = await listarClientes();
        document.getElementById('totalClientes').textContent = clientes.length;
        div.innerHTML = clientes.length
            ? clientes.map(renderCliente).join('')
            : emptyHTML('bi-people', 'Nenhum cliente.');
    } catch (e) { msg('danger', e.message || 'Erro ao carregar clientes.'); div.innerHTML = ''; }
}

function renderCliente(c) {
    const nome = c.usuario?.nome || 'Sem nome';
    const av   = nome.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
    const nEquip = c.equipamentos?.length ?? c.qtdEquipamentos ?? '—';
    const nDiag  = c.protocolos?.length   ?? c.qtdDiagnosticos ?? '—';
    return `<div class="diag-item">
        <div class="avatar" style="width:36px;height:36px;font-size:13px;flex-shrink:0">${av}</div>
        <div class="diag-info">
            <div class="diag-title">${esc(nome)}</div>
            <div class="diag-desc">${esc(c.usuario?.email || '')} · ${esc(c.cidade || '')}${c.estado ? ' — ' + esc(c.estado) : ''}</div>
        </div>
        <div class="diag-meta" style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
            <button class="btn-top" style="font-size:11px;padding:4px 10px" onclick="abrirCliente(${c.id})"><i class="bi bi-info-circle"></i> Mais informações</button>
            <div style="display:flex;gap:4px">
                <button class="btn-top" onclick="editarCliente(${c.id})"><i class="bi bi-pencil"></i></button>
                <button class="btn-top danger" onclick="excluirCliente(${c.id})"><i class="bi bi-trash"></i></button>
            </div>
        </div>
    </div>`;
}

// ── Modal de Detalhes do Cliente (com Equipamentos e Histórico) ──
function abrirCliente(id) {
    const c = clientes.find(x => x.id === id);
    if (!c) return;
    clienteAtual = c;
    const u    = c.usuario || {};
    const nome = u.nome || '—';
    const av   = nome.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();

    document.getElementById('mcAvatar').textContent = av;
    t('mcNome', nome); 
    t('mcEmail', u.email); 
    t('mcCpf', u.cpf); 
    t('mcTel', u.telefone);
    t('mcCep', c.cep); 
    t('mcUf', c.estado); 
    t('mcCid', c.cidade);
    t('mcBai', c.bairro); 
    t('mcRua', c.rua); 
    t('mcNum', c.numero);
    t('mcComp', c.complemento || 'Não informado');

    const equips  = c.equipamentos || [];
    const nProtoc = c.protocolos?.length ?? protos.filter(p => (p.idCliente || p.cliente?.id) === id).length;
    document.getElementById('mcQtdEquip').textContent = equips.length;
    document.getElementById('mcQtdDiag').textContent  = nProtoc;

    renderEquipamentos(equips);
    renderHistCliente(c);
    clienteTab('dados', document.querySelector('#modalCliente .tab-btn'));
    am('modalCliente');
}

function clienteTab(nome, btn) {
    ['ctabDados','ctabEquipamentos','ctabHistorico'].forEach(id => {
        document.getElementById(id).style.display = 'none';
    });
    document.querySelectorAll('#modalCliente .tab-btn').forEach(b => b.classList.remove('active'));
    document.getElementById('ctab' + nome.charAt(0).toUpperCase() + nome.slice(1)).style.display = 'block';
    if (btn) btn.classList.add('active');
}

function renderEquipamentos(equips) {
    const div = document.getElementById('mcEquipList');
    if (!equips || !equips.length) {
        div.innerHTML = `<div class="empty-state"><i class="bi bi-laptop"></i><p>Nenhum equipamento cadastrado.</p></div>`;
        return;
    }
    const ICONS = { roteador:'bi-router', ONU:'bi-router-fill', modem:'bi-router-fill', switch:'bi-diagram-3', outro:'bi-cpu' };
    div.innerHTML = equips.map(eq => `
        <div class="equip-item">
            <i class="bi ${ICONS[eq.tipo] || 'bi-cpu'} equip-icon"></i>
            <div class="equip-info">
                <div class="en">${esc(eq.nome || eq.modelo || 'Equipamento')}</div>
                <div class="es">${esc(eq.tipo || '')}${eq.numeroSerie ? ' · SN: ' + eq.numeroSerie : ''}${eq.macAddress ? ' · ' + eq.macAddress : ''}</div>
            </div>
        </div>`
    ).join('');
}

function renderHistCliente(c) {
    const tbody = document.getElementById('mcHistBody');
    const prots = c.protocolos || protos.filter(p => (p.idCliente || p.cliente?.id) === c.id);
    if (!prots.length) {
        tbody.innerHTML = `<tr><td colspan="4"><div class="empty-state"><p>Nenhum protocolo registrado.</p></div></td></tr>`;
        return;
    }
    tbody.innerHTML = prots.map(p => {
        const s = SMAP[p.status] || { badge:'badge-blue', label: p.status };
        return `<tr>
            <td>#${esc(p.id)}</td>
            <td>${esc(p.tipoProblema || p.problema?.tipoProblema || '—')}</td>
            <td><span class="diag-badge ${s.badge}">${s.label}</span></td>
            <td>${fmt(p.dataInicio)}</td>
        </tr>`;
    }).join('');
}

// ── Cadastrar Equipamento (dentro do modal de cliente) ──
function abrirModalEquip() {
    document.getElementById('equipSucesso').style.display = 'none';
    document.getElementById('equipForm').style.display    = 'block';
    document.getElementById('equipFooter').style.display  = 'flex';
    ['eqModelo','eqSerial','eqMarca',].forEach(id => document.getElementById(id).value = '');
    document.getElementById('eqTipo').value = '';
    am('modalEquip');
}

async function salvarEquipamento() {
    if (!clienteAtual) return;
    const modelo = document.getElementById('eqModelo').value.trim();
    const tipo = document.getElementById('eqTipo').value;
    if (!modelo) { msg('danger', 'Informe o nome/modelo do equipamento.'); return; }
    if (!tipo) { msg('danger', 'Selecione o tipo do equipamento.'); return; }

    const btn = btnLoading('btnSalvarEquip', 'Salvando...');
    try {
        const payload = {
            modelo,
            tipo,
            marca: document.getElementById('eqMarca').value,
            numeroSerie: document.getElementById('eqSerial').value,
        };
        const email = clienteAtual.usuario?.email;
        if (!email) throw new Error('Email do cliente não encontrado.');
        await registrarEquipamento(email, payload);

        if (!clienteAtual.equipamentos) clienteAtual.equipamentos = [];
        clienteAtual.equipamentos.push(payload);
        document.getElementById('mcQtdEquip').textContent = clienteAtual.equipamentos.length;
        renderEquipamentos(clienteAtual.equipamentos);

        document.getElementById('equipForm').style.display    = 'none';
        document.getElementById('equipFooter').style.display  = 'none';
        document.getElementById('equipSucesso').style.display = 'block';
        setTimeout(() => fm('modalEquip'), 2000);
    } catch(e) {
        msg('danger', e.message || 'Erro ao cadastrar equipamento.');
    } finally {
        btnReset(btn, 'Cadastrar');
    }
}

function editarCliente(id) {
    const c = clientes.find(x => x.id === id);
    if (!c) return;
    clienteEditando = c.id;
    const campos = { cliNome: c.usuario?.nome, cliEmail: c.usuario?.email, cliTelefone: c.usuario?.telefone, cliCpf: c.usuario?.cpf, cliCep: c.cep, cliEstado: c.estado, cliCidade: c.cidade, cliBairro: c.bairro, cliRua: c.rua, cliNumero: c.numero, cliComplemento: c.complemento };
    Object.entries(campos).forEach(([id, val]) => { document.getElementById(id).value = val || ''; });
    document.getElementById('cliSenha').placeholder = 'Deixe em branco para manter a senha atual';
    document.getElementById('btnSalvarCliente').innerHTML = `<i class="bi bi-check2"></i> Salvar`;
    am('modalNovoCliente');
}

function abrirModalNovoCliente() {
    clienteEditando = null;
    ['cliNome','cliEmail','cliSenha','cliTelefone','cliCpf','cliCep','cliEstado','cliCidade','cliBairro','cliRua','cliNumero','cliComplemento']
        .forEach(id => document.getElementById(id).value = '');
    document.getElementById('cliSenha').placeholder = 'Mínimo 6 caracteres';
    resetModalCliente();
    am('modalNovoCliente');
}

async function excluirCliente(id) {
    if (!confirm('Deseja excluir este cliente?')) return;
    try {
        await deletarCliente(id);
        msg('success', 'Cliente excluído com sucesso!');
        carregarClientes();
    } catch (e) { msg('danger', e.message || 'Erro ao excluir cliente.'); }
}

async function salvarCliente() {
    const nome     = document.getElementById('cliNome').value.trim();
    const email    = document.getElementById('cliEmail').value.trim();
    const senha    = document.getElementById('cliSenha').value;
    const telefone = document.getElementById('cliTelefone').value;
    const cpf      = document.getElementById('cliCpf').value;

    if (!nome || !email || !telefone || !cpf) { msg('danger', 'Preencha os campos obrigatórios.'); return; }
    if (!clienteEditando && !senha)           { msg('danger', 'Informe uma senha para o novo cliente.'); return; }
    if (senha && senha.length < 6)            { msg('danger', 'Senha deve ter no mínimo 6 caracteres.'); return; }

    const estaEditando = clienteEditando;
    const btn = btnLoading('btnSalvarCliente', 'Salvando...');

    const enderecoFields = () => ({
        rua: document.getElementById('cliRua').value,
        numero: document.getElementById('cliNumero').value,
        bairro: document.getElementById('cliBairro').value,
        cep: document.getElementById('cliCep').value,
        cidade: document.getElementById('cliCidade').value,
        estado: document.getElementById('cliEstado').value,
        complemento: document.getElementById('cliComplemento').value,
    });

    try {
        const dados = estaEditando
            ? { ...enderecoFields(), usuario: { nome, email, telefone, cpf, ...(senha ? { senha } : {}) } }
            : { nome, email, senha, telefone, cpf, ...enderecoFields() };

        estaEditando ? await atualizarCliente(estaEditando, dados) : await cadastrarCliente(dados);

        mostrarSucesso('cliSucesso', 'cliForm', 'cliFooter', estaEditando ? 'Cliente atualizado com sucesso!' : 'Cliente cadastrado com sucesso!');
        setTimeout(() => { fm('modalNovoCliente'); msg('success', `Cliente ${nome} ${estaEditando ? 'atualizado' : 'cadastrado'} com sucesso!`); carregarClientes(); }, 2000);
    } catch (e) {
        msg('danger', e.message || 'Erro ao salvar cliente.');
    } finally {
        btnReset(btn, estaEditando ? 'Salvar' : 'Cadastrar');
    }
}

// ── Máscaras de cliente ──
document.getElementById('cliTelefone').addEventListener('input', function () {
    this.value = this.value.replace(/\D/g,'').replace(/^(\d{2})(\d)/,'($1) $2').replace(/(\d{5})(\d{1,4})$/,'$1-$2');
});
document.getElementById('cliCpf').addEventListener('input', function () {
    this.value = this.value.replace(/\D/g,'').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{1,2})$/,'$1-$2');
});
document.getElementById('cliCep').addEventListener('input', function () {
    this.value = this.value.replace(/\D/g,'').replace(/(\d{5})(\d)/,'$1-$2');
});
document.getElementById('cliCep').addEventListener('blur', async function () {
    const cep = this.value.replace(/\D/g,'');
    if (cep.length !== 8) return;
    try {
        const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
        const d = await r.json();
        if (d.erro) { msg('danger','CEP não encontrado.'); return; }
        document.getElementById('cliEstado').value = d.uf || '';
        document.getElementById('cliCidade').value = d.localidade || '';
        document.getElementById('cliBairro').value = d.bairro || '';
        document.getElementById('cliRua').value    = d.logradouro || '';
    } catch { msg('danger', 'Erro ao consultar CEP.'); }
});

// ══════════════════════════════════════════════════════
// ATENDENTES
// ══════════════════════════════════════════════════════
let atendentes = [];
let atendenteEditando = null;

async function carregarAtendentes() {
    const div = document.getElementById('listaAtendentes');
    div.innerHTML = loadingHTML('bi-person-badge');
    try {
        atendentes = await listarAtendentes();
        document.getElementById('totalAtendentes').textContent = atendentes.length;
        div.innerHTML = atendentes.length
            ? atendentes.map(renderAtendente).join('')
            : emptyHTML('bi-person-badge', 'Nenhum atendente cadastrado.');
    } catch (e) { msg('danger', e.message || 'Erro ao carregar atendentes.'); div.innerHTML = ''; }
}

function renderAtendente(a) {
    const nome = a.nome || '—';
    const av   = nome.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();
    return `<div class="diag-item">
        <div class="avatar avatar-admin" style="width:36px;height:36px;font-size:13px;flex-shrink:0">${av}</div>
        <div class="diag-info">
            <div class="diag-title">${esc(nome)}</div>
            <div class="diag-desc">${esc(a.email || '')}</div>
        </div>
        <div class="diag-meta">
            <button class="btn-top" onclick="editarAtendente(${a.id})"><i class="bi bi-pencil"></i></button>
            <button class="btn-top danger" onclick="excluirAtendente(${a.id})"><i class="bi bi-trash"></i> Excluir</button>
        </div>
    </div>`;
}

function abrirModalNovoAtendente() {
    atendenteEditando = null;
    ['atenNome','atenEmail','atenSenha','atenTelefone','atenCpf'].forEach(id => document.getElementById(id).value = '');
    resetModalAtendente();
    am('modalNovoAtendente');
}

function editarAtendente(id) {
    const a = atendentes.find(x => x.id === id);
    if (!a) return;
    atendenteEditando = a.id;
    document.getElementById('atenNome').value     = a.nome     || '';
    document.getElementById('atenEmail').value    = a.email    || '';
    document.getElementById('atenTelefone').value = a.telefone || '';
    document.getElementById('atenCpf').value      = a.cpf      || '';
    document.getElementById('atenSenha').value       = '';
    document.getElementById('atenSenha').placeholder = 'Deixe em branco para manter a senha atual';
    document.getElementById('atenSucesso').style.display = 'none';
    document.getElementById('atenForm').style.display    = 'block';
    document.getElementById('atenFooter').style.display  = 'flex';
    document.getElementById('btnSalvarAtendente').innerHTML = `<i class="bi bi-check2"></i> Salvar`;
    am('modalNovoAtendente');
}

async function excluirAtendente(id) {
    if (!confirm('Tem certeza que deseja excluir este atendente?')) return;
    try {
        await deletarAtendente(id);
        msg('success', 'Atendente excluído com sucesso!');
        carregarAtendentes();
    } catch (e) { msg('danger', e.message || 'Erro ao excluir atendente.'); }
}

async function salvarAtendente() {
    const nome     = document.getElementById('atenNome').value.trim();
    const email    = document.getElementById('atenEmail').value.trim();
    const senha    = document.getElementById('atenSenha').value;
    const telefone = document.getElementById('atenTelefone').value;
    const cpf      = document.getElementById('atenCpf').value;

    if (!nome || !email || !telefone || !cpf) { msg('danger', 'Preencha todos os campos.'); return; }
    if (!atendenteEditando && !senha)          { msg('danger', 'Informe uma senha para o novo atendente.'); return; }
    if (senha && senha.length < 6)             { msg('danger', 'Senha deve ter no mínimo 6 caracteres.'); return; }

    const estaEditando = atendenteEditando;
    const btn = btnLoading('btnSalvarAtendente', 'Salvando...');

    try {
        const dados = { nome, email, telefone, cpf, ...(senha ? { senha } : {}) };
        estaEditando ? await atualizarAtendente(estaEditando, dados) : await cadastrarAtendente(dados);

        mostrarSucesso('atenSucesso', 'atenForm', 'atenFooter', estaEditando ? 'Atendente atualizado com sucesso!' : 'Atendente cadastrado com sucesso!');
        setTimeout(() => { fm('modalNovoAtendente'); msg('success', `Atendente ${nome} ${estaEditando ? 'atualizado' : 'cadastrado'} com sucesso!`); carregarAtendentes(); }, 2000);
    } catch (e) {
        msg('danger', e.message || 'Erro ao salvar atendente.');
    } finally {
        btnReset(btn, estaEditando ? 'Salvar' : 'Cadastrar');
    }
}

// ── Máscaras de atendente ──
document.getElementById('atenTelefone').addEventListener('input', function () {
    this.value = this.value.replace(/\D/g,'').replace(/^(\d{2})(\d)/,'($1) $2').replace(/(\d{5})(\d{1,4})$/,'$1-$2');
});
document.getElementById('atenCpf').addEventListener('input', function () {
    this.value = this.value.replace(/\D/g,'').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d)/,'$1.$2').replace(/(\d{3})(\d{1,2})$/,'$1-$2');
});

// ══════════════════════════════════════════════════════
// PROTOCOLOS
// ══════════════════════════════════════════════════════
let protos = [];
let filtroPendentes = false;

async function carregarProtocolos() {
    const div = document.getElementById('listaProtocolos');
    div.innerHTML = loadingHTML('bi-file-text');
    try {
        protos = await listarProtocolos();
        document.getElementById('totalProtocolos').textContent = protos.length;
        document.getElementById('totalPendentes').textContent  = protos.filter(p => p.status === 'aberto' || p.status === 'em_analise').length;

        // Últimos protocolos na visão geral
        const ini = document.getElementById('listaProtocolosInicio');
        if (ini) ini.innerHTML = protos.length
            ? protos.slice(0, 4).map(p => renderProtocolo(p, true)).join('')
            : emptyHTML('bi-inbox', 'Nenhum protocolo.');

        const lista = filtroPendentes ? protos.filter(p => p.status !== 'fechado') : protos;
        div.innerHTML = lista.length
            ? lista.map(p => renderProtocolo(p)).join('')
            : emptyHTML('bi-inbox', 'Nenhum protocolo.');
    } catch (e) { msg('danger', e.message || 'Erro ao carregar protocolos.'); div.innerHTML = ''; }
}

function renderProtocolo(p, mini = false) {
    const s = SMAP[p.status] || { dot: 'dot-blue', badge: 'badge-blue', label: p.status };

    const acoes = mini ? '' : `
        <button class="btn-top" style="font-size:11px;padding:4px 10px" onclick="abrirProtocolo(${p.id})">
            <i class="bi bi-info-circle"></i> Detalhes
        </button>
        <button class="btn-top danger" style="font-size:11px;padding:4px 10px" onclick="excluirProtocolo(${p.id})">
            <i class="bi bi-trash"></i> Excluir
        </button>`;

    return `<div class="diag-item">
        <div class="diag-dot ${s.dot}"></div>
        <div class="diag-info">
            <div class="diag-title">Protocolo #${esc(p.id)} <span style="font-size:11px;color:var(--color-muted);font-weight:400;margin-left:6px">${esc(p.nomeCliente || '')}</span></div>
            <div class="diag-desc">${esc(p.tipoProblema || p.observacao) || 'Sem observação'}</div>
        </div>
        <div class="diag-meta" style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
            <div class="diag-date">${fmt(p.dataInicio)}</div>
            <span class="diag-badge ${s.badge}">${s.label}</span>
            ${acoes}
        </div>
    </div>`;
}

function irProtocolosPendentes() {
    const id = 'Protocolos';
    SECOES.forEach(s => { const e = document.getElementById('secao' + s); if (e) e.style.display = 'none'; });
    document.getElementById('secaoProtocolos').style.display = 'block';
    document.getElementById('topbarTitle').textContent = 'Protocolos';
    document.getElementById('mensagem').innerHTML = '';
    document.querySelectorAll('.sidebar-nav li').forEach(l => l.classList.remove('active'));

    filtroPendentes = true;
    document.getElementById('subtituloProtocolos').textContent = 'Exibindo apenas protocolos pendentes';
    carregarProtocolos();
    return false;
}

let protoAtual = null;

function abrirProtocolo(id) {
    protoAtual = protos.find(p => p.id === id);
    if (!protoAtual) return;
    const p = protoAtual;
    const s = SMAP[p.status] || { label: p.status };
    t('mpId',       '#' + p.id);
    t('mpStatus',   s.label);
    t('mpInicio',   fmt(p.dataInicio));
    t('mpEnc',      fmt(p.dataEncerramento));
    t('mpCliente',  p.nomeCliente || p.cliente?.usuario?.nome);
    t('mpEquip',    p.modeloEquipamento || p.equipamento?.modelo);
    t('mpProblema', p.tipoProblema || p.problema?.tipoProblema);
    t('mpSolucao',  p.tipoSolucao  || p.solucao?.tipoSolucao);
    t('mpObs',      p.observacao);
    document.getElementById('mpSelectStatus').value = p.status || 'aberto';
    document.getElementById('mpAcoes').style.display = p.status === 'fechado' ? 'none' : 'block';

    const fb = p.feedback || p.avaliacao;
    const fbBox = document.getElementById('mpFeedbackBox');

    if (fbBox) {
        if (fb) {
            fbBox.style.display = 'block';
            const nota = fb.nota || fb.avaliacao || fb.rating || 0;
            t('mpFeedbackNota', nota + '/5');
            document.getElementById('mpFeedbackStars').innerHTML =
                Array.from({length:5}, (_,i) => `<i class="bi bi-star${i < nota ? '-fill' : ''}"></i>`).join('');
            t('mpFeedbackTxt', fb.comentario || fb.texto || '');
        } else {
            fbBox.style.display = 'none';
        }
    }

    am('modalProtocolo');
}

async function salvarStatusP() {
    if (!protoAtual) return;
    const novoStatus = document.getElementById('mpSelectStatus').value;

    if (novoStatus === 'fechado') {
        const solucao = protoAtual.tipoSolucao || protoAtual.solucao?.tipoSolucao;
        if (!solucao) {
            msg('danger', 'Para encerrar o protocolo, a solução precisa estar preenchida.');
            return;
        }
    }

    try {
        await atualizarStatusProtocolo(protoAtual.id, novoStatus);
        msg('success', `Status do Protocolo #${protoAtual.id} atualizado!`);
        fm('modalProtocolo');
        carregarProtocolos();
    } catch(e) {
        msg('danger', e.message || 'Erro ao atualizar status.');
    }
}

async function excluirProtocolo(id) {
    if (!confirm(`Excluir o protocolo #${id}? Esta ação não pode ser desfeita.`)) return;
    try {
        await deletarProtocolo(id);
        msg('success', `Protocolo #${id} excluído com sucesso!`);
        carregarProtocolos();
    } catch (e) { msg('danger', e.message || 'Erro ao excluir protocolo.'); }
}

function gerarOSdoP() {
    fm('modalProtocolo');
    abrirModalNovaOS(protoAtual);
}

async function abrirModalNovoProtocolo() {
    document.getElementById('protoSucesso').style.display = 'none';
    document.getElementById('protoForm').style.display    = 'block';
    document.getElementById('protoFooter').style.display  = 'flex';
    ['protoObs','protoSolucao','protoBuscaCliente'].forEach(id => document.getElementById(id).value = '');
    document.getElementById('protoProblema').value = '';
    document.getElementById('protoStatus').value   = 'aberto';
    document.getElementById('protoCliente').value  = '';
    document.getElementById('protoClientePreview').style.display  = 'none';
    document.getElementById('protoBuscaResultados').style.display = 'none';
    document.getElementById('protoEquipamento').innerHTML = '<option value="">Selecione um cliente primeiro...</option>';
    if (!clientes.length) clientes = await listarClientes();
    am('modalNovoProtocolo');
}

function filtrarClientes(texto) {
    const resultados = document.getElementById('protoBuscaResultados');
    if (!texto.trim()) { resultados.style.display = 'none'; return; }
    const filtrados = clientes.filter(c =>
        c.usuario?.nome?.toLowerCase().includes(texto.toLowerCase()) ||
        c.usuario?.email?.toLowerCase().includes(texto.toLowerCase())
    );
    if (!filtrados.length) { resultados.style.display = 'none'; return; }
    resultados.style.display = 'block';
    resultados.innerHTML = filtrados.map(c => `
        <div onclick="selecionarClienteProtocolo(${c.id})" style="padding:10px 14px;cursor:pointer;font-size:13px;border-bottom:1px solid var(--color-border)"
             onmouseover="this.style.background='var(--color-bg)'" onmouseout="this.style.background='transparent'">
            <div style="font-weight:500">${esc(c.usuario?.nome || '')}</div>
            <div style="font-size:11.5px;color:var(--color-muted)">${esc(c.usuario?.email || '')}</div>
        </div>`).join('');
}

function selecionarClienteProtocolo(id) {
    const c = clientes.find(x => x.id === id);
    if (!c) return;
    document.getElementById('protoCliente').value       = id;
    document.getElementById('protoBuscaCliente').value  = c.usuario?.nome || '';
    document.getElementById('protoBuscaResultados').style.display = 'none';
    aoSelecionarClienteProtocolo();
}

document.addEventListener('click', e => {
    if (!e.target.closest('#protoBuscaCliente') && !e.target.closest('#protoBuscaResultados'))
        document.getElementById('protoBuscaResultados').style.display = 'none';
});

async function aoSelecionarClienteProtocolo() {
    const idCliente = document.getElementById('protoCliente').value;
    const preview   = document.getElementById('protoClientePreview');
    const selEquip  = document.getElementById('protoEquipamento');
    if (!idCliente) { preview.style.display = 'none'; selEquip.innerHTML = '<option value="">Selecione um cliente primeiro...</option>'; return; }
    const cliente = clientes.find(c => c.id === parseInt(idCliente));
    const u = cliente?.usuario || {};
    t('pcEmail', u.email); t('pcTel', u.telefone);
    t('pcEnd', [cliente.rua, cliente.numero, cliente.bairro, cliente.cidade, cliente.estado].filter(Boolean).join(', ') || '—');
    preview.style.display = 'block';
    try {
        const equips = await meusEquipamentos(u.email);
        selEquip.innerHTML = equips.length
            ? '<option value="">Selecione...</option>' + equips.map(eq => `<option value="${eq.id}">${esc(eq.modelo || 'Equipamento #' + eq.id)}</option>`).join('')
            : '<option value="">Cliente sem equipamentos cadastrados</option>';
    } catch { selEquip.innerHTML = '<option value="">Erro ao carregar equipamentos</option>'; }
}

async function salvarNovoProtocolo() {
    const idCliente     = parseInt(document.getElementById('protoCliente').value);
    const idEquipamento = parseInt(document.getElementById('protoEquipamento').value);
    const tipoProblema  = document.getElementById('protoProblema').value;
    const status        = document.getElementById('protoStatus').value;
    const observacao    = document.getElementById('protoObs').value.trim();
    const idUsuario     = usuario.id;

    if (!idCliente)     { msg('danger', 'Selecione um cliente.'); return; }
    if (!idEquipamento) { msg('danger', 'Selecione um equipamento.'); return; }
    if (!tipoProblema)  { msg('danger', 'Selecione um problema.'); return; }
    if (!idUsuario)     { msg('danger', 'Erro de sessão. Faça login novamente.'); return; }

    const btn = btnLoading('btnSalvarProtocolo', 'Criando...');
    try {
        const problemas = await listarProblemas();
        const problema  = problemas.find(p => p.tipoProblema === tipoProblema);
        if (!problema) throw new Error('Tipo de problema não encontrado no sistema.');
        await criarProtocolo({ idCliente, idEquipamento, idProblema: problema.id, idUsuario, status, observacao });
        mostrarSucesso('protoSucesso', 'protoForm', 'protoFooter', 'Protocolo criado com sucesso!');
        setTimeout(() => { fm('modalNovoProtocolo'); msg('success', 'Protocolo criado com sucesso!'); carregarProtocolos(); }, 1500);
    } catch (e) {
        msg('danger', e.message || 'Erro ao criar protocolo.');
    } finally {
        btnReset(btn, 'Criar');
    }
}

// ══════════════════════════════════════════════════════
// EQUIPAMENTOS
// ══════════════════════════════════════════════════════
let equipamentos = [];

async function carregarEquipamentos() {
    const div = document.getElementById('listaEquipamentos');
    div.innerHTML = loadingHTML('bi-laptop');
    try {
        equipamentos = await listarEquipamentos();
        div.innerHTML = equipamentos.length
            ? equipamentos.map(eq => {
                const nome    = eq.modelo || 'Equipamento';
                const cliente = eq.cliente?.usuario?.nome || '—';
                return `<div class="diag-item">
                    <div class="diag-info">
                        <div class="diag-title">${esc(nome)} <span style="font-size:11px;color:var(--color-muted);font-weight:400;margin-left:6px">${esc(cliente)}</span></div>
                        <div class="diag-desc">${esc(eq.tipo || '')}${eq.numeroSerie ? ' · SN: ' + esc(eq.numeroSerie) : ''}</div>
                    </div>
                    <div class="diag-meta">
                        <button class="btn-top danger" style="font-size:11px;padding:4px 10px" onclick="excluirEquipamento(${eq.id})"><i class="bi bi-trash"></i> Excluir</button>
                    </div>
                </div>`;
            }).join('')
            : emptyHTML('bi-laptop', 'Nenhum equipamento.');
    } catch (e) { msg('danger', e.message || 'Erro ao carregar equipamentos.'); div.innerHTML = ''; }
}

async function excluirEquipamento(id) {
    if (!confirm('Tem certeza que deseja excluir este equipamento?')) return;
    try {
        await deletarEquipamento(id);
        msg('success', 'Equipamento excluído com sucesso!');
        carregarEquipamentos();
    } catch (e) { msg('danger', e.message || 'Erro ao excluir equipamento.'); }
}

// ══════════════════════════════════════════════════════
// AGENDA
// ══════════════════════════════════════════════════════
async function consultarVagasAdmin() {
    const data    = document.getElementById('vagasData').value;
    const periodo = document.getElementById('vagasPeriodo').value;
    const out     = document.getElementById('vagasResultado');
    if (!data) { out.textContent = ''; return; }
    out.textContent = 'Consultando...';
    try {
        const r = await consultarVagas(data, periodo);
        const label = periodo === 'manha' ? 'manhã' : 'tarde';
        const cor   = r.vagasDisponiveis <= 0 ? '#D93B2B' : r.vagasDisponiveis === 1 ? '#C98A00' : '#0E9E6E';
        out.innerHTML = `<i class="bi bi-calendar-check" style="color:${cor};margin-right:4px"></i> <strong style="color:${cor}">${r.vagasDisponiveis}</strong> vaga(s) disponível(is) de ${r.vagasTotal} para ${label}.`;
    } catch { out.textContent = 'Erro ao consultar vagas.'; }
}

// ══════════════════════════════════════════════════════
// ORDENS DE SERVIÇO
// ══════════════════════════════════════════════════════
let todasOrdens = [];
let ordemAtual  = null;

async function carregarOrdens() {
    const div = document.getElementById('listaOrdens');
    div.innerHTML = loadingHTML('bi-clipboard-check');
    try {
        todasOrdens = await listarOrdens();
        div.innerHTML = todasOrdens.length
            ? todasOrdens.map(o => {
                const s = SMOS[o.statusOs] || { dot: 'dot-blue', badge: 'badge-blue', label: o.statusOs || '—' };
                return `<div class="diag-item">
                    <div class="diag-dot ${s.dot}"></div>
                    <div class="diag-info">
                        <div class="diag-title">OS #${esc(o.id)} <span style="font-size:11px;color:var(--color-muted);font-weight:400;margin-left:6px">Protocolo #${esc(o.idProtocolo)}</span></div>
                        <div class="diag-desc">${esc(o.nomeCliente) || '—'} · ${esc(o.tipoProblema) || '—'}</div>
                    </div>
                    <div class="diag-meta" style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
                        <div class="diag-date">${fmt(o.osInicio)}</div>
                        <span class="diag-badge ${s.badge}">${s.label}</span>
                        <button class="btn-top" style="font-size:11px;padding:4px 10px" onclick='abrirOS(${JSON.stringify(o)})'><i class="bi bi-info-circle"></i> Detalhes</button>
                    </div>
                </div>`;
            }).join('')
            : emptyHTML('bi-clipboard-x', 'Nenhuma OS.');
    } catch (e) { msg('danger', e.message || 'Erro ao carregar OS.'); div.innerHTML = ''; }
}

function abrirOS(o) {
    ordemAtual = o;
    t('mosId',   '#' + o.id);
    t('mosP',    '#' + (o.idProtocolo || '—'));
    t('mosSt',   SMOS[o.statusOs]?.label || o.statusOs || '—');
    t('mosPer',  o.periodo === 'manha' ? 'Manhã' : o.periodo === 'tarde' ? 'Tarde' : o.periodo || '—');
    t('mosIni',  fmt(o.osInicio)); t('mosPrev', fmt(o.dataPrevista)); t('mosEncD', fmt(o.osEncerramento));
    t('mosNome', o.nomeCliente); t('mosTel', o.telefoneCliente); t('mosEnd', o.enderecoCompleto);
    t('mosEquip', o.modeloEquipamento); t('mosProb', o.tipoProblema); t('mosTestes', o.testesFeitoS);
    document.getElementById('mosSolucaoEncerrar').value = '';
    document.getElementById('mosEncerrarBox').style.display = o.statusOs === 'encerrada' ? 'none' : 'block';
    am('modalOSDetalhe');
}

async function encerrarOSModal() {
    if (!ordemAtual) return;
    const solucao = document.getElementById('mosSolucaoEncerrar').value.trim();
    if (!solucao) { msg('danger', 'Descreva a solução aplicada antes de encerrar a OS.'); return; }
    try {
        await encerrarOS(ordemAtual.id, solucao);
        msg('success', `OS #${ordemAtual.id} encerrada com sucesso!`);
        fm('modalOSDetalhe');
        carregarOrdens();
    } catch (e) { msg('danger', e.message || 'Erro ao encerrar OS.'); }
}

async function excluirOSModal() {
    if (!ordemAtual) return;
    if (!confirm(`Excluir a OS #${ordemAtual.id}? Esta ação não pode ser desfeita.`)) return;
    try {
        await deletarOS(ordemAtual.id);
        msg('success', `OS #${ordemAtual.id} excluída com sucesso!`);
        fm('modalOSDetalhe');
        carregarOrdens();
    } catch (e) { msg('danger', e.message || 'Erro ao excluir OS.'); }
}

// ── Nova OS ──
function abrirModalNovaOS(protocolo) {
    document.getElementById('novaOSSucesso').style.display    = 'none';
    document.getElementById('novaOSForm').style.display       = 'block';
    document.getElementById('novaOSFooter').style.display     = 'flex';
    ['novaOSBusca','novaOSTestes','novaOSPrevista','novaOSIdProtocolo'].forEach(id => document.getElementById(id).value = '');
    document.getElementById('novaOSPeriodo').value            = '';
    document.getElementById('previewProtocolo').style.display = 'none';
    if (protocolo) preencherPreviewOS(protocolo);
    am('modalNovaOS');
}

function preencherPreviewOS(p) {
    document.getElementById('novaOSIdProtocolo').value = p.id;
    document.getElementById('novaOSBusca').value       = p.id;
    t('pvCliente',  p.nomeCliente  || p.cliente?.usuario?.nome);
    t('pvProblema', p.tipoProblema || p.problema?.tipoProblema);
    t('pvEquip',    p.modeloEquipamento || p.equipamento?.modelo);
    t('pvSolucao',  p.tipoSolucao  || p.solucao?.tipoSolucao);
    t('pvObs', p.observacao);
    document.getElementById('previewProtocolo').style.display = 'block';
}

async function buscarProtocoloOS() {
    const id = parseInt(document.getElementById('novaOSBusca').value);
    if (!id) { msg('danger', 'Informe o ID do protocolo.'); return; }
    const local = protos.find(x => x.id === id);
    if (local) { preencherPreviewOS(local); return; }
    try {
        const res = await fetch(`http://localhost:8081/api/protocolos/${id}`, {
            headers: { 'Content-Type': 'application/json', Authorization: `Bearer ${usuario.token}` }
        });
        if (!res.ok) throw new Error('Protocolo não encontrado.');
        preencherPreviewOS(await res.json());
    } catch (e) { msg('danger', e.message || 'Protocolo não encontrado.'); }
}

async function salvarNovaOS() {
    const idP     = parseInt(document.getElementById('novaOSIdProtocolo').value);
    const testes  = document.getElementById('novaOSTestes').value.trim();
    const periodo = document.getElementById('novaOSPeriodo').value;
    const data    = document.getElementById('novaOSPrevista').value;

    if (!idP)     { msg('danger', 'Busque um protocolo antes de gerar a OS.'); return; }
    if (!testes)  { msg('danger', 'Informe os testes realizados.'); return; }
    if (!periodo) { msg('danger', 'Selecione o período da visita.'); return; }
    if (!data)    { msg('danger', 'Informe a data prevista da visita.'); return; }

    const btn = btnLoading('btnSalvarOS', 'Gerando...');
    try {
        const resposta = await criarOrdemServico({ idProtocolo: idP, testesFeitoS: testes, dataPrevista: data, periodo, statusOs: 'andamento' });
        document.getElementById('novaOSForm').style.display    = 'none';
        document.getElementById('novaOSFooter').style.display  = 'none';
        document.getElementById('novaOSSucesso').style.display = 'block';
        t('novaOSSucessoDetalhe', `OS #${resposta?.id || ''} gerada! Fechando em instantes.`);
        setTimeout(() => { fm('modalNovaOS'); msg('success', `OS #${resposta?.id || ''} gerada!`); carregarOrdens(); }, 2000);
    } catch (e) {
        msg('danger', e.message || 'Erro ao gerar OS.');
    } finally {
        btnReset(btn, 'Gerar OS');
    }
}

// ══════════════════════════════════════════════════════
// UTILITÁRIOS DE UI
// ══════════════════════════════════════════════════════
function loadingHTML(icon) {
    return `<div class="empty-state"><i class="bi bi-hourglass-split"></i><p>Carregando...</p></div>`;
}
function emptyHTML(icon, texto) {
    return `<div class="empty-state"><i class="bi ${icon}"></i><p>${texto}</p></div>`;
}
function mostrarSucesso(idSucesso, idForm, idFooter, mensagem) {
    document.getElementById(idSucesso).style.display = 'block';
    document.querySelector(`#${idSucesso} strong`).textContent = mensagem;
    document.getElementById(idForm).style.display    = 'none';
    document.getElementById(idFooter).style.display  = 'none';
}
function btnLoading(id, texto) {
    const btn = document.getElementById(id);
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm"></span> ${texto}`;
    return btn;
}
function btnReset(btn, label) {
    btn.disabled = false;
    btn.innerHTML = `<i class="bi bi-check2"></i> ${label}`;
}

// ── Init ─────────────────────────────────────────────
carregarClientes();
carregarProtocolos();
carregarAtendentes();
carregarOrdens();