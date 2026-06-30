//── Sessão ───────────────────────────────────────────


const usuario = JSON.parse(localStorage.getItem('usuario') || 'null');
if (!usuario) { window.location.href = 'login.html'; }
if (usuario.perfil === 'cliente') window.location.href = 'cliente.html';
if (usuario.perfil === 'atendente') window.location.href = 'atendente.html';

const ini = usuario.nome?.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase() || '?';
document.getElementById('nomeUsuario').textContent   = usuario.nome;
document.getElementById('nomeSidebar').textContent   = usuario.nome;
document.getElementById('avatarSidebar').textContent = ini;

function sair() { localStorage.clear(); window.location.href = 'login.html'; }

// ── Backup ───────────────────────────────────────────
async function fazerBackup() {
    try {
        const dados = await gerarBackup();
        const blob  = new Blob([JSON.stringify(dados, null, 2)], { type: 'application/json' });
        const url   = URL.createObjectURL(blob);
        const a     = document.createElement('a');
        a.href      = url;
        a.download  = `helpnet-backup-${new Date().toISOString().slice(0,10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        msg('success', 'Backup gerado com sucesso!');
    } catch(e) {
        msg('danger', e.message || 'Erro ao gerar backup.');
    }
}

function abrirRestaurar() {
    document.getElementById('inputRestaurar').click();
}

document.getElementById('inputRestaurar').addEventListener('change', async function () {
    const file = this.files[0];
    if (!file) return;
    try {
        const text = await file.text();
        const dados = JSON.parse(text);
        await restaurarBackup(dados);
        msg('success', 'Backup restaurado com sucesso! Recarregando...');
        setTimeout(() => location.reload(), 2000);
    } catch(e) {
        msg('danger', e.message || 'Erro ao restaurar backup.');
    }
    this.value = '';
});

async function reiniciarSistema() {
    if (!confirm('Tem certeza que deseja reiniciar o sistema? Todos os dados serão apagados.')) return;
    try {
        await request('/api/sistema/reiniciar', { method: 'POST' });
        msg('success', 'Sistema reiniciado. Recarregando...');
        setTimeout(() => location.reload(), 2000);
    } catch(e) {
        msg('danger', e.message || 'Erro ao reiniciar.');
    }
}

// ── BroadcastChannel ─────────────────────────────────
const syncChannel = new BroadcastChannel('helpnet-sync');

syncChannel.addEventListener('message', (event) => {
    const m = event.data;
    if (!m) return;

    if (m.tipo === 'equipamento-cadastrado' || m.tipo === 'equipamento-excluido' || m.tipo === 'equipamento-atualizado') {
        if (clienteAtual && m.dados?.email === clienteAtual.usuario?.email) recarregarEquipamentosCliente();
        const secCli = document.getElementById('secaoClientes');
        if (secCli && secCli.style.display !== 'none') carregarClientes();
        const secEq = document.getElementById('secaoEquipamentos');
        if (secEq && secEq.style.display !== 'none') carregarEquipamentos();
    }
    if (m.tipo === 'cliente-cadastrado' || m.tipo === 'cliente-atualizado' || m.tipo === 'cliente-excluido') {
        const secCli = document.getElementById('secaoClientes');
        if (secCli && secCli.style.display !== 'none') carregarClientes();
    }
    if (m.tipo === 'protocolo-atualizado' || m.tipo === 'protocolo-criado' || m.tipo === 'protocolo-excluido') {
        const secP = document.getElementById('secaoProtocolos');
        if (secP && secP.style.display !== 'none') carregarProtocolos();
        const secI = document.getElementById('secaoInicio');
        if (secI && secI.style.display !== 'none') carregarProtocolos();
    }
    if (m.tipo === 'os-atualizada' || m.tipo === 'os-criada' || m.tipo === 'os-excluida') {
        const secO = document.getElementById('secaoOrdens');
        if (secO && secO.style.display !== 'none') carregarOrdens();
    }
    if (m.tipo === 'atendente-cadastrado' || m.tipo === 'atendente-atualizado' || m.tipo === 'atendente-excluido') {
        const secA = document.getElementById('secaoAtendentes');
        if (secA && secA.style.display !== 'none') carregarAtendentes();
    }
});

// ── Helpers ──────────────────────────────────────────
function t(id, v)  { const e = document.getElementById(id); if (e) e.textContent = v || '—'; }
function fmt(d) { if (!d) return '—'; const s = String(d).split('T')[0];return new Date(s + 'T12:00:00').toLocaleDateString('pt-BR');}
function esc(x)    { const d = document.createElement('span'); d.textContent = x ?? ''; return d.innerHTML; }

function msg(tipo, texto) {
    const d = document.createElement('div');
    d.className = `alert alert-${tipo} alert-dismissible`;
    d.innerHTML = `${esc(texto)}<button class="btn-close" onclick="this.parentElement.remove()">✕</button>`;
    const c = document.getElementById('mensagem');
    c.innerHTML = ''; c.appendChild(d);
    c.scrollIntoView({ behavior: 'smooth', block: 'start' });
}

function am(id) { document.getElementById(id).classList.add('open'); }
function fm(id) {
    document.getElementById(id).classList.remove('open');
    if (id === 'modalNovoCliente') {
        clienteEditando = null;
        document.getElementById('cliSucesso').style.display = 'none';
        document.getElementById('cliForm').style.display    = 'block';
        document.getElementById('cliFooter').style.display  = 'flex';
        document.getElementById('btnSalvarCliente').innerHTML = `<i class="bi bi-check2"></i> Cadastrar`;
    }
    if (id === 'modalEquip') {
        equipEditando = null;
    }
    if (id === 'modalEquipAdmin') {
        equipAdminEditando = null;
        document.getElementById('eqAdminSucesso').style.display = 'none';
        document.getElementById('eqAdminForm').style.display    = 'block';
        document.getElementById('eqAdminFooter').style.display  = 'flex';
        document.getElementById('btnSalvarEquipAdmin').innerHTML = `<i class="bi bi-check2"></i> Cadastrar`;
    }
    if (id === 'modalProtocolo') {
        protoAtual = null;
    }
}

document.querySelectorAll('.hn-modal-backdrop').forEach(m =>
    m.addEventListener('click', e => { if (e.target === m) m.classList.remove('open'); })
);

function loadingHTML() {
    return `<div class="empty-state"><i class="bi bi-hourglass-split"></i><p>Carregando...</p></div>`;
}
function emptyHTML(icon, texto) {
    return `<div class="empty-state"><i class="bi ${icon}"></i><p>${texto}</p></div>`;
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

// ── Navegação ─────────────────────────────────────────
const SECOES  = ['Inicio','Protocolos','Ordens','Clientes','Equipamentos','Atendentes','Historico'];
const TITULOS = {
    Inicio:'Início', Protocolos:'Protocolos', Ordens:'Ordens de Serviço',
    Clientes:'Clientes', Equipamentos:'Equipamentos', Atendentes:'Atendentes', Historico:'Histórico'
};

function ir(nome, link) {
    const id = nome[0].toUpperCase() + nome.slice(1);
    SECOES.forEach(s => { const e = document.getElementById('secao'+s); if (e) e.style.display = 'none'; });
    const alvo = document.getElementById('secao'+id);
    if (alvo) alvo.style.display = 'block';
    document.getElementById('topbarTitle').textContent = TITULOS[id] || '';
    document.getElementById('mensagem').innerHTML = '';
    document.querySelectorAll('.sidebar-nav li').forEach(l => l.classList.remove('active'));
    if (link) link.closest('li').classList.add('active');
    if (nome === 'protocolos')    carregarProtocolos();
    if (nome === 'clientes')      carregarClientes();
    if (nome === 'ordens')        carregarOrdens();
    if (nome === 'equipamentos')  carregarEquipamentos();
    if (nome === 'atendentes')    carregarAtendentes();
    if (nome === 'historico')     carregarHistorico();
    return false;
}

// ══════════════════════════════════════════════════════════════════
//  STATUS MAPS
// ══════════════════════════════════════════════════════════════════
const SMAP = {
    fechado:    { dot:'dot-green', badge:'badge-green', label:'Resolvido'  },
    em_analise: { dot:'dot-amber', badge:'badge-amber', label:'Em análise' },
    aberto:     { dot:'dot-blue',  badge:'badge-blue',  label:'Aberto'     },
};
const SMOS = {
    aberta:       { dot:'dot-blue',  badge:'badge-blue',  label:'Aberta'       },
    andamento:    { dot:'dot-amber', badge:'badge-amber', label:'Em andamento' },
    em_andamento: { dot:'dot-amber', badge:'badge-amber', label:'Em andamento' },
    encerrada:    { dot:'dot-green', badge:'badge-green', label:'Encerrada'    },
};

// ══════════════════════════════════════════════════════════════════
//  CLIENTES
// ══════════════════════════════════════════════════════════════════
let clientes       = [];
let clienteEditando = null;
let clienteAtual   = null;

async function carregarClientes() {
    const div = document.getElementById('listaClientes');
    div.innerHTML = loadingHTML();
    try {
        clientes = await listarClientes();
        document.getElementById('totalClientes').textContent = clientes.length;
        div.innerHTML = clientes.length
            ? clientes.map(renderCliente).join('')
            : emptyHTML('bi-people', 'Nenhum cliente.');
    } catch(e) { msg('danger', e.message || 'Erro ao carregar clientes.'); div.innerHTML = ''; }
}

function renderCliente(c) {
    const nome = c.usuario?.nome || 'Sem nome';
    const av   = nome.split(' ').map(n => n[0]).slice(0,2).join('').toUpperCase();
    return `<div class="diag-item">
        <div class="avatar" style="width:36px;height:36px;font-size:13px;flex-shrink:0">${av}</div>
        <div class="diag-info">
            <div class="diag-title">${esc(nome)}</div>
            <div class="diag-desc">${esc(c.usuario?.email || '')} &middot; ${esc(c.cidade || '')}${c.estado ? ' &mdash; '+esc(c.estado) : ''}</div>
        </div>
        <div class="diag-meta" style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
            <button class="btn-top" style="font-size:11px;padding:4px 10px" onclick="abrirC(${c.id})"><i class="bi bi-info-circle"></i> Mais informa&ccedil;&otilde;es</button>
            <button class="btn-top" style="font-size:11px;padding:4px 10px" onclick="editarCliente(${c.id})"><i class="bi bi-pencil"></i> Editar</button>
            <button class="btn-top btn-danger-soft" style="font-size:11px;padding:4px 10px" onclick="excluirCliente(${c.id}, '${esc(nome)}')"><i class="bi bi-trash"></i> Excluir</button>
        </div>
    </div>`;
}

async function excluirCliente(id, nome) {
    if (!confirm(`Excluir o cliente "${nome}"? Essa a&ccedil;&atilde;o n&atilde;o pode ser desfeita.`)) return;
    try {
        await deletarCliente(id);
        syncChannel.postMessage({ tipo: 'cliente-excluido', dados: { id } });
        msg('success', `Cliente exclu&iacute;do com sucesso.`);
        carregarClientes();
    } catch(e) { msg('danger', e.message || 'Erro ao excluir cliente.'); }
}

// ── Modal Detalhes do Cliente ──
async function abrirC(id) {
    const c = clientes.find(x => x.id === id);
    if (!c) return;
    clienteAtual = c;
    const u    = c.usuario || {};
    const nome = u.nome || '&mdash;';
    const av   = nome.split(' ').map(n => n[0]).slice(0,2).join('').toUpperCase();

    document.getElementById('mcAvatar').textContent = av;
    t('mcNome', nome); t('mcEmail', u.email); t('mcCpf', u.cpf); t('mcTel', u.telefone);
    t('mcCep', c.cep); t('mcUf', c.estado); t('mcCid', c.cidade);
    t('mcBai', c.bairro); t('mcRua', c.rua); t('mcNum', c.numero);
    t('mcComp', c.complemento || 'N&atilde;o informado');

    const nProtoc = c.protocolos?.length ?? protos.filter(p => (p.idCliente || p.cliente?.id) === id).length;
    document.getElementById('mcQtdDiag').textContent  = nProtoc;
    document.getElementById('mcQtdEquip').textContent = '...';

    try {
        const equips = u.email ? await meusEquipamentos(u.email) : [];
        clienteAtual.equipamentos = equips;
        document.getElementById('mcQtdEquip').textContent = equips.length;
        renderEquipamentosCliente(equips);
    } catch(e) {
        document.getElementById('mcQtdEquip').textContent = '0';
        renderEquipamentosCliente([]);
    }

    renderHistCliente(c);
    clienteTab('dados', document.querySelector('#modalCliente .tab-btn'));
    am('modalCliente');
}

function clienteTab(nome, btn) {
    ['ctabDados','ctabEquipamentos','ctabHistorico'].forEach(id =>
        document.getElementById(id).style.display = 'none'
    );
    document.querySelectorAll('#modalCliente .tab-btn').forEach(b => b.classList.remove('active'));
    document.getElementById('ctab' + nome.charAt(0).toUpperCase() + nome.slice(1)).style.display = 'block';
    if (btn) btn.classList.add('active');
}

function renderEquipamentosCliente(equips) {
    const div = document.getElementById('mcEquipList');
    if (!equips || !equips.length) {
        div.innerHTML = emptyHTML('bi-laptop', 'Nenhum equipamento cadastrado.');
        return;
    }
    const ICONS = { roteador:'bi-router', ONU:'bi-router-fill' };
    div.innerHTML = equips.map(eq => `
        <div class="equip-item">
            <i class="bi ${ICONS[eq.tipo] || 'bi-router'} equip-icon"></i>
            <div class="equip-info">
                <div class="en">${esc(eq.modelo || 'Equipamento')}</div>
                <div class="es">${esc(eq.tipo || '')}${eq.marca ? ' &middot; '+eq.marca : ''}${eq.numeroSerie ? ' &middot; SN: '+eq.numeroSerie : ''}</div>
            </div>
            <div style="display:flex;gap:6px;flex-shrink:0">
                <button class="btn-top" style="font-size:11px;padding:3px 8px" onclick="abrirEditarEquipCliente(${eq.id})"><i class="bi bi-pencil"></i></button>
                <button class="btn-top btn-danger-soft" style="font-size:11px;padding:3px 8px" onclick="excluirEquipCliente(${eq.id})"><i class="bi bi-trash"></i></button>
            </div>
        </div>`
    ).join('');
}

function abrirEditarEquipCliente(id) {
    const eq = clienteAtual.equipamentos?.find(e => e.id === id);
    if (!eq) return;
    equipEditando = eq.id;
    document.getElementById('eqModelo').value  = eq.modelo || '';
    document.getElementById('eqTipo').value    = eq.tipo   || '';
    document.getElementById('eqMarca').value   = eq.marca  || '';
    document.getElementById('eqSerial').value  = eq.numeroSerie || '';
    document.getElementById('eqClienteVinculo').value = clienteAtual.usuario?.email || '';
    document.getElementById('eqClienteVinculoRow').style.display = 'none';
    document.getElementById('equipSucesso').style.display = 'none';
    document.getElementById('equipForm').style.display    = 'block';
    document.getElementById('equipFooter').style.display  = 'flex';
    document.getElementById('btnSalvarEquip').innerHTML   = `<i class="bi bi-check2"></i> Salvar`;
    am('modalEquip');
}

async function excluirEquipCliente(id) {
    if (!confirm('Excluir este equipamento?')) return;
    try {
        await deletarEquipamento(id);
        syncChannel.postMessage({ tipo: 'equipamento-excluido', dados: { email: clienteAtual.usuario?.email } });
        await recarregarEquipamentosCliente();
        msg('success', 'Equipamento exclu&iacute;do.');
    } catch(e) { msg('danger', e.message || 'Erro ao excluir equipamento.'); }
}

async function recarregarEquipamentosCliente() {
    if (!clienteAtual?.usuario?.email) return;
    try {
        const equips = await meusEquipamentos(clienteAtual.usuario.email);
        clienteAtual.equipamentos = equips;
        document.getElementById('mcQtdEquip').textContent = equips.length;
        renderEquipamentosCliente(equips);
    } catch(e) { console.warn('Erro ao recarregar equipamentos:', e); }
}

function renderHistCliente(c) {
    const tbody = document.getElementById('mcHistBody');
    const prots = c.protocolos || protos.filter(p => (p.idCliente || p.cliente?.id) === c.id);
    if (!prots.length) {
        tbody.innerHTML = `<tr><td colspan="4">${emptyHTML('bi-inbox', 'Nenhum protocolo registrado.')}</td></tr>`;
        return;
    }
    tbody.innerHTML = prots.map(p => {
        const s = SMAP[p.status] || { badge:'badge-blue', label: p.status };
        return `<tr>
            <td>#${esc(p.id)}</td>
            <td>${esc(p.tipoProblema || p.problema?.tipoProblema || '&mdash;')}</td>
            <td><span class="diag-badge ${s.badge}">${s.label}</span></td>
            <td>${fmt(p.dataInicio)}</td>
        </tr>`;
    }).join('');
}

// bot&atilde;o de novo protocolo dentro do hist&oacute;rico do cliente
function abrirNovoProtocoloDoCliente() {
    fm('modalCliente');
    abrirModalNovoProtocolo(clienteAtual);
}

// ── Cadastrar/Editar Cliente ──
function abrirModalNovoCliente() {
    clienteEditando = null;
    ['cliNome','cliEmail','cliSenha','cliTelefone','cliCpf','cliCep','cliEstado','cliCidade','cliBairro','cliRua','cliNumero','cliComplemento']
        .forEach(id => { document.getElementById(id).value = ''; });
    document.getElementById('cliSenha').placeholder = 'M&iacute;nimo 6 caracteres';
    document.getElementById('cliSucesso').style.display = 'none';
    document.getElementById('cliForm').style.display    = 'block';
    document.getElementById('cliFooter').style.display  = 'flex';
    document.getElementById('btnSalvarCliente').innerHTML = `<i class="bi bi-check2"></i> Cadastrar`;
    am('modalNovoCliente');
}

function editarCliente(id) {
    const c = clientes.find(x => x.id === id);
    if (!c) return;
    clienteEditando = c.id;
    const campos = {
        cliNome: c.usuario?.nome, cliEmail: c.usuario?.email,
        cliTelefone: c.usuario?.telefone, cliCpf: c.usuario?.cpf,
        cliCep: c.cep, cliEstado: c.estado, cliCidade: c.cidade,
        cliBairro: c.bairro, cliRua: c.rua, cliNumero: c.numero, cliComplemento: c.complemento
    };
    Object.entries(campos).forEach(([id, val]) => { document.getElementById(id).value = val || ''; });
    document.getElementById('cliSenha').value = '';
    document.getElementById('cliSenha').placeholder = 'Deixe em branco para manter a senha atual';
    document.getElementById('cliSucesso').style.display = 'none';
    document.getElementById('cliForm').style.display    = 'block';
    document.getElementById('cliFooter').style.display  = 'flex';
    document.getElementById('btnSalvarCliente').innerHTML = `<i class="bi bi-check2"></i> Salvar`;
    am('modalNovoCliente');
}

async function salvarCliente() {
    const nome     = document.getElementById('cliNome').value.trim();
    const email    = document.getElementById('cliEmail').value.trim();
    const senha    = document.getElementById('cliSenha').value;
    const telefone = document.getElementById('cliTelefone').value;
    const cpf      = document.getElementById('cliCpf').value;

    if (!nome || !email || !telefone || !cpf) { msg('danger','Preencha os campos obrigat&oacute;rios.'); return; }
    if (!clienteEditando && !senha)           { msg('danger','Informe uma senha para o novo cliente.'); return; }
    if (senha && senha.length < 6)            { msg('danger','Senha deve ter no m&iacute;nimo 6 caracteres.'); return; }

    const estaEditando = clienteEditando;
    const btn = btnLoading('btnSalvarCliente', 'Salvando...');
    const end = () => ({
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
            ? { ...end(), usuario: { nome, email, telefone, cpf, ...(senha ? { senha } : {}) } }
            : { nome, email, senha, telefone, cpf, ...end() };
        estaEditando ? await atualizarCliente(estaEditando, dados) : await cadastrarCliente(dados);
        syncChannel.postMessage({ tipo: estaEditando ? 'cliente-atualizado' : 'cliente-cadastrado', dados: {} });

        document.getElementById('cliSucesso').style.display = 'block';
        document.getElementById('cliForm').style.display    = 'none';
        document.getElementById('cliFooter').style.display  = 'none';
        document.querySelector('#cliSucesso strong').textContent = estaEditando
            ? 'Cliente atualizado com sucesso!' : 'Cliente cadastrado com sucesso!';
        setTimeout(() => { fm('modalNovoCliente'); msg('success', `Cliente ${nome} ${estaEditando?'atualizado':'cadastrado'} com sucesso!`); carregarClientes(); }, 2000);
    } catch(e) {
        msg('danger', e.message || 'Erro ao salvar cliente.');
    } finally { btnReset(btn, estaEditando ? 'Salvar' : 'Cadastrar'); }
}

// M&aacute;scaras cliente
document.getElementById('cliTelefone').addEventListener('input', function () {
    this.value = this.value.replace(/\\\\D/g,'').replace(/^(\\\\d{2})(\\\\d)/,'($1) $2').replace(/(\\\\d{5})(\\\\d{1,4})$/,'$1-$2');
});
document.getElementById('cliCpf').addEventListener('input', function () {
    this.value = this.value.replace(/\\\\D/g,'').replace(/(\\\\d{3})(\\\\d)/,'$1.$2').replace(/(\\\\d{3})(\\\\d)/,'$1.$2').replace(/(\\\\d{3})(\\\\d{1,2})$/,'$1-$2');
});
document.getElementById('cliCep').addEventListener('input', function () {
    this.value = this.value.replace(/\\\\D/g,'').replace(/(\\\\d{5})(\\\\d)/,'$1-$2');
});
document.getElementById('cliCep').addEventListener('blur', async function () {
    const cep = this.value.replace(/\\\\D/g,'');
    if (cep.length !== 8) return;
    try {
        const r = await fetch(`https://viacep.com.br/ws/${cep}/json/`);
        const d = await r.json();
        if (d.erro) { msg('danger','CEP n&atilde;o encontrado.'); return; }
        document.getElementById('cliEstado').value = d.uf || '';
        document.getElementById('cliCidade').value = d.localidade || '';
        document.getElementById('cliBairro').value = d.bairro || '';
        document.getElementById('cliRua').value    = d.logradouro || '';
    } catch { msg('danger','Erro ao consultar CEP.'); }
});

// ── Equipamento (modal compartilhado cliente) ──
let equipEditando = null;

function abrirModalEquip() {
    equipEditando = null;
    ['eqModelo','eqSerial','eqMarca','eqClienteVinculo'].forEach(id => { document.getElementById(id).value = ''; });
    document.getElementById('eqTipo').value = '';
    document.getElementById('eqClienteVinculoRow').style.display = 'flex';
    document.getElementById('equipSucesso').style.display = 'none';
    document.getElementById('equipForm').style.display    = 'block';
    document.getElementById('equipFooter').style.display  = 'flex';
    document.getElementById('btnSalvarEquip').innerHTML   = `<i class="bi bi-check2"></i> Cadastrar`;
    am('modalEquip');
}

// autocomplete clientes no campo de v&iacute;nculo
document.getElementById('eqClienteVinculo').addEventListener('input', function () {
    const q = this.value.toLowerCase().trim();
    const lista = document.getElementById('eqClienteSugestoes');
    if (!q || !clientes.length) { lista.innerHTML = ''; lista.style.display = 'none'; return; }
    const matches = clientes.filter(c =>
        (c.usuario?.nome || '').toLowerCase().includes(q) ||
        (c.usuario?.email || '').toLowerCase().includes(q)
    ).slice(0,6);
    if (!matches.length) { lista.innerHTML = ''; lista.style.display = 'none'; return; }
    lista.innerHTML = matches.map(c =>
        `<div class="autocomplete-item" onclick="selecionarClienteEquip('${esc(c.usuario?.email)}', '${esc(c.usuario?.nome)}')">${esc(c.usuario?.nome)} <span style="color:var(--color-muted);font-size:11px">${esc(c.usuario?.email)}</span></div>`
    ).join('');
    lista.style.display = 'block';
});

function selecionarClienteEquip(email, nome) {
    document.getElementById('eqClienteVinculo').value = email;
    document.getElementById('eqClienteVinculo').dataset.nome = nome;
    document.getElementById('eqClienteSugestoes').style.display = 'none';
}

document.addEventListener('click', e => {
    if (!e.target.closest('#eqClienteVinculo') && !e.target.closest('#eqClienteSugestoes')) {
        const lista = document.getElementById('eqClienteSugestoes');
        if (lista) lista.style.display = 'none';
    }
});

async function salvarEquipamento() {
    const modelo = document.getElementById('eqModelo').value.trim();
    const tipo   = document.getElementById('eqTipo').value;
    if (!modelo) { msg('danger','Informe o modelo do equipamento.'); return; }
    if (!tipo)   { msg('danger','Selecione o tipo do equipamento.'); return; }

    const payload = {
        modelo, tipo,
        marca: document.getElementById('eqMarca').value,
        numeroSerie: document.getElementById('eqSerial').value,
    };

    const btn = btnLoading('btnSalvarEquip', 'Salvando...');
    try {
        if (equipEditando) {
            await atualizarEquipamento(equipEditando, payload);
            syncChannel.postMessage({ tipo: 'equipamento-atualizado', dados: {} });
            if (clienteAtual) await recarregarEquipamentosCliente();
        } else {
            const email = document.getElementById('eqClienteVinculo').value.trim();
            if (!email) { msg('danger','Informe o e-mail do cliente para vincular.'); btnReset(btn,'Cadastrar'); return; }
            await registrarEquipamento(email, payload);
            syncChannel.postMessage({ tipo: 'equipamento-cadastrado', dados: { email } });
        }

        if (document.getElementById('secaoEquipamentos')?.style.display !== 'none') carregarEquipamentos();

        document.getElementById('equipForm').style.display    = 'none';
        document.getElementById('equipFooter').style.display  = 'none';
        document.getElementById('equipSucesso').style.display = 'block';
        setTimeout(() => fm('modalEquip'), 2000);
    } catch(e) {
        msg('danger', e.message || 'Erro ao salvar equipamento.');
    } finally { btnReset(btn, equipEditando ? 'Salvar' : 'Cadastrar'); }
}

// ── Abre modal equip dentro do cliente (sem campo de v&iacute;nculo) ──
function abrirModalEquipCliente() {
    equipEditando = null;
    ['eqModelo','eqSerial','eqMarca'].forEach(id => { document.getElementById(id).value = ''; });
    document.getElementById('eqTipo').value = '';
    document.getElementById('eqClienteVinculo').value = clienteAtual?.usuario?.email || '';
    document.getElementById('eqClienteVinculoRow').style.display = 'none';
    document.getElementById('equipSucesso').style.display = 'none';
    document.getElementById('equipForm').style.display    = 'block';
    document.getElementById('equipFooter').style.display  = 'flex';
    document.getElementById('btnSalvarEquip').innerHTML   = `<i class="bi bi-check2"></i> Cadastrar`;
    am('modalEquip');
}

// ══════════════════════════════════════════════════════════════════
//  EQUIPAMENTOS ADMIN (se&ccedil;&atilde;o dedicada com CRUD completo)
// ══════════════════════════════════════════════════════════════════
let todosEquipamentos = [];
let equipAdminEditando = null;
let equipAdminClienteSelecionado = null;

async function carregarEquipamentos() {
    const div = document.getElementById('listaEquipamentos');
    div.innerHTML = loadingHTML();
    try {
        todosEquipamentos = await listarEquipamentos();
        if (!clientes.length) { try { clientes = await listarClientes(); } catch(e) {} }
        renderEquipamentos(todosEquipamentos);
    } catch(e) { msg('danger', e.message || 'Erro ao carregar equipamentos.'); div.innerHTML = ''; }
}

function renderEquipamentos(lista) {
    const div = document.getElementById('listaEquipamentos');
    if (!lista.length) { div.innerHTML = emptyHTML('bi-router','Nenhum equipamento.'); return; }
    const ICONS = { roteador:'bi-router', ONU:'bi-router-fill' };
    div.innerHTML = lista.map(eq => {
        const cliNome = eq.cliente?.usuario?.nome || '&mdash;';
        return `<div class="diag-item">
            <i class="bi ${ICONS[eq.tipo] || 'bi-router'}" style="font-size:22px;color:var(--color-accent);flex-shrink:0"></i>
            <div class="diag-info">
                <div class="diag-title">${esc(eq.modelo || 'Equipamento')}</div>
                <div class="diag-desc">${esc(eq.tipo || '')}${eq.marca ? ' &middot; '+eq.marca : ''}${eq.numeroSerie ? ' &middot; SN: '+eq.numeroSerie : ''}</div>
                <div class="diag-desc" style="margin-top:2px"><i class="bi bi-person" style="margin-right:4px"></i>${esc(cliNome)}</div>
            </div>
            <div class="diag-meta" style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
                <button class="btn-top" style="font-size:11px;padding:4px 10px" onclick="abrirEditarEquipAdmin(${eq.id})"><i class="bi bi-pencil"></i> Editar</button>
                <button class="btn-top btn-danger-soft" style="font-size:11px;padding:4px 10px" onclick="excluirEquipAdmin(${eq.id})"><i class="bi bi-trash"></i> Excluir</button>
            </div>
        </div>`;
    }).join('');
}

function abrirModalNovoEquipamentoAdmin() {
    equipAdminEditando = null;
    equipAdminClienteSelecionado = null;
    ['eqAdminModelo','eqAdminMarca','eqAdminSerial','eqAdminBuscaCliente'].forEach(id => {
        const el = document.getElementById(id); if(el) el.value = '';
    });
    document.getElementById('eqAdminTipo').value = '';
    document.getElementById('eqAdminClienteId').value = '';
    document.getElementById('eqAdminBuscaCliente').disabled = false;
    document.getElementById('eqAdminClientePreview').style.display = 'none';
    document.getElementById('eqAdminBuscaResultados').style.display = 'none';
    document.getElementById('eqAdminSucesso').style.display = 'none';
    document.getElementById('eqAdminForm').style.display    = 'block';
    document.getElementById('eqAdminFooter').style.display  = 'flex';
    document.getElementById('eqAdminTitulo').textContent = 'Cadastrar Equipamento';
    document.getElementById('btnSalvarEquipAdmin').innerHTML = `<i class="bi bi-check2"></i> Cadastrar`;
    am('modalEquipAdmin');
}

function abrirEditarEquipAdmin(id) {
    const eq = todosEquipamentos.find(e => e.id === id);
    if (!eq) return;
    equipAdminEditando = eq.id;
    document.getElementById('eqAdminModelo').value = eq.modelo || '';
    document.getElementById('eqAdminTipo').value   = eq.tipo   || '';
    document.getElementById('eqAdminMarca').value  = eq.marca  || '';
    document.getElementById('eqAdminSerial').value = eq.numeroSerie || '';

    const cli = eq.cliente || clientes.find(c => c.id === eq.clienteId || c.usuario?.email === eq.clienteEmail);
    if (cli) {
        equipAdminClienteSelecionado = cli;
        document.getElementById('eqAdminBuscaCliente').value = cli.usuario?.nome || '';
        document.getElementById('eqAdminClienteId').value = cli.id || '';
        document.getElementById('eqAdminPvNome').textContent  = cli.usuario?.nome  || '—';
        document.getElementById('eqAdminPvEmail').textContent = cli.usuario?.email || '—';
        document.getElementById('eqAdminClientePreview').style.display = 'block';
    }

    document.getElementById('eqAdminBuscaCliente').disabled = true;

    document.getElementById('eqAdminSucesso').style.display = 'none';
    document.getElementById('eqAdminForm').style.display    = 'block';
    document.getElementById('eqAdminFooter').style.display  = 'flex';
    document.getElementById('eqAdminTitulo').textContent = 'Editar Equipamento';
    document.getElementById('btnSalvarEquipAdmin').innerHTML = `<i class="bi bi-check2"></i> Salvar`;
    am('modalEquipAdmin');
}

async function excluirEquipAdmin(id) {
    if (!confirm('Excluir este equipamento?')) return;
    try {
        await deletarEquipamento(id);
        syncChannel.postMessage({ tipo: 'equipamento-excluido', dados: {} });
        msg('success','Equipamento exclu&iacute;do.');
        carregarEquipamentos();
    } catch(e) { msg('danger', e.message || 'Erro ao excluir equipamento.'); }
}

// Autocomplete cliente no modal admin
document.getElementById('eqAdminBuscaCliente').addEventListener('input', function () {
    const q = this.value.toLowerCase().trim();
    const lista = document.getElementById('eqAdminBuscaResultados');
    if (!q || !clientes.length) { lista.innerHTML = ''; lista.style.display = 'none'; return; }
    const matches = clientes.filter(c =>
        (c.usuario?.nome || '').toLowerCase().includes(q) ||
        (c.usuario?.email || '').toLowerCase().includes(q) ||
        (c.usuario?.cpf || '').replace(/\\D/g,'').includes(q.replace(/\\D/g,''))
    ).slice(0,6);
    if (!matches.length) { lista.innerHTML = ''; lista.style.display = 'none'; return; }
    lista.innerHTML = matches.map((c,i) =>
        `<div class="autocomplete-item" onclick="selecionarClienteEquipAdmin(${i})">${esc(c.usuario?.nome)} <span style="color:var(--color-muted);font-size:11px">${esc(c.usuario?.email || c.usuario?.cpf || '')}</span></div>`
    ).join('');
    lista._matches = matches;
    lista.style.display = 'block';
});

function selecionarClienteEquipAdmin(idx) {
    const lista = document.getElementById('eqAdminBuscaResultados');
    const c = lista._matches[idx];
    if (!c) return;
    equipAdminClienteSelecionado = c;
    document.getElementById('eqAdminBuscaCliente').value = c.usuario?.nome || '';
    document.getElementById('eqAdminClienteId').value = c.id || '';
    document.getElementById('eqAdminPvNome').textContent = c.usuario?.nome || '&mdash;';
    document.getElementById('eqAdminPvEmail').textContent = c.usuario?.email || '&mdash;';
    document.getElementById('eqAdminClientePreview').style.display = 'block';
    lista.style.display = 'none';
}

document.addEventListener('click', e => {
    if (!e.target.closest('#eqAdminBuscaCliente') && !e.target.closest('#eqAdminBuscaResultados')) {
        const lista = document.getElementById('eqAdminBuscaResultados');
        if (lista) lista.style.display = 'none';
    }
});

async function salvarEquipamentoAdmin() {
    const modelo = document.getElementById('eqAdminModelo').value.trim();
    const tipo   = document.getElementById('eqAdminTipo').value;
    const clienteId = document.getElementById('eqAdminClienteId').value;

    if (!modelo) { msg('danger','Informe o modelo do equipamento.'); return; }
    if (!tipo)   { msg('danger','Selecione o tipo do equipamento.'); return; }
    if (!clienteId && !equipAdminEditando) { msg('danger','Selecione um cliente para vincular.'); return; }

    const payload = {
        modelo, tipo,
        marca: document.getElementById('eqAdminMarca').value,
        numeroSerie: document.getElementById('eqAdminSerial').value,
        ...(clienteId ? { cliente: { id: parseInt(clienteId) } } : {})
    };

    const btn = btnLoading('btnSalvarEquipAdmin', 'Salvando...');
    try {
        if (equipAdminEditando) {
            await atualizarEquipamento(equipAdminEditando, payload);
            syncChannel.postMessage({ tipo: 'equipamento-atualizado', dados: {} });
        } else {
            const c = clientes.find(x => x.id == clienteId);
            if (!c || !c.usuario?.email) { msg('danger','Cliente n&atilde;o encontrado.'); btnReset(btn,'Cadastrar'); return; }
            await registrarEquipamento(c.usuario.email, payload);
            syncChannel.postMessage({ tipo: 'equipamento-cadastrado', dados: { email: c.usuario.email } });
        }

        document.getElementById('eqAdminForm').style.display    = 'none';
        document.getElementById('eqAdminFooter').style.display  = 'none';
        document.getElementById('eqAdminSucesso').style.display = 'block';
        setTimeout(() => { fm('modalEquipAdmin'); carregarEquipamentos(); }, 2000);
    } catch(e) {
        msg('danger', e.message || 'Erro ao salvar equipamento.');
    } finally { btnReset(btn, equipAdminEditando ? 'Salvar' : 'Cadastrar'); }
}

// ══════════════════════════════════════════════════════════════════
//  PROTOCOLOS
// ══════════════════════════════════════════════════════════════════
let protos      = [];
let protoAtual  = null;

function renderProtos(lista) {
    const div = document.getElementById('listaProtocolos');
    if (!lista.length) { div.innerHTML = emptyHTML('bi-inbox','Nenhum protocolo.'); return; }
    div.innerHTML = lista.map(p => {
        const s = SMAP[p.status] || { dot:'dot-blue', badge:'badge-blue', label: p.status };
        return `<div class="diag-item">
            <div class="diag-dot ${s.dot}"></div>
            <div class="diag-info">
                <div class="diag-title">Protocolo #${esc(p.id)}
                    <span style="font-size:11px;color:var(--color-muted);font-weight:400;margin-left:6px">${esc(p.nomeCliente || p.cliente?.usuario?.nome || '')}</span>
                </div>
                <div class="diag-desc">${esc(p.tipoProblema || p.problema?.tipoProblema || p.observacao) || 'Sem descri&ccedil;&atilde;o'}</div>
            </div>
            <div class="diag-meta" style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
                <div class="diag-date">${fmt(p.dataInicio)}</div>
                <span class="diag-badge ${s.badge}">${s.label}</span>
                <button class="btn-top" style="font-size:11px;padding:4px 10px" onclick="abrirP(${p.id})"><i class="bi bi-info-circle"></i> Detalhes</button>
                <button class="btn-top btn-danger-soft" style="font-size:11px;padding:4px 10px" onclick="excluirProto(${p.id})"><i class="bi bi-trash"></i> Excluir</button>
            </div>
        </div>`;
    }).join('');
}

async function carregarProtocolos() {
    const div = document.getElementById('listaProtocolos');
    div.innerHTML = loadingHTML();
    try {
        protos = await listarProtocolos();
        document.getElementById('totalProtocolos').textContent = protos.length;
        document.getElementById('totalAbertos').textContent    = protos.filter(p => p.status === 'aberto').length;
        renderProtos(protos);
        const ini = document.getElementById('listaProtocolosInicio');
        if (ini) {
            ini.innerHTML = protos.length
                ? protos.slice(0,4).map(p => {
                    const s = SMAP[p.status] || { dot:'dot-blue', badge:'badge-blue', label: p.status };
                    return `<div class="diag-item">
                        <div class="diag-dot ${s.dot}"></div>
                        <div class="diag-info">
                            <div class="diag-title">Protocolo #${esc(p.id)}</div>
                            <div class="diag-desc">${esc(p.tipoProblema || p.observacao) || 'Sem observa&ccedil;&atilde;o'}</div>
                        </div>
                        <div class="diag-meta">
                            <div class="diag-date">${fmt(p.dataInicio)}</div>
                            <span class="diag-badge ${s.badge}">${s.label}</span>
                        </div>
                    </div>`;
                }).join('')
                : emptyHTML('bi-inbox','Nenhum protocolo ainda.');
        }
    } catch(e) { msg('danger', e.message || 'Erro ao carregar protocolos.'); div.innerHTML = ''; }
}

async function excluirProto(id) {
    if (!confirm(`Excluir o protocolo #${id}? Essa a&ccedil;&atilde;o n&atilde;o pode ser desfeita.`)) return;
    try {
        await deletarProtocolo(id);
        syncChannel.postMessage({ tipo: 'protocolo-excluido', dados: { id } });
        msg('success','Protocolo exclu&iacute;do.');
        carregarProtocolos();
    } catch(e) { msg('danger', e.message || 'Erro ao excluir protocolo.'); }
}

function filtrarProtos(texto) {
    const q = texto.toLowerCase().trim();
    if (!q) { renderProtos(protos); return; }
    renderProtos(protos.filter(p =>
        String(p.id).includes(q) ||
        (p.nomeCliente || p.cliente?.usuario?.nome || '').toLowerCase().includes(q) ||
        (p.cpfCliente  || p.cliente?.usuario?.cpf  || '').replace(/\\D/g,'').includes(q.replace(/\\D/g,'')) ||
        (p.tipoProblema || '').toLowerCase().includes(q)
    ));
}

function filtrar(status, btn) {
    document.querySelectorAll('.filter-bar .btn-top').forEach(b => b.classList.remove('af'));
    if (btn) btn.classList.add('af');
    renderProtos(status === 'todos' ? protos : protos.filter(p => p.status === status));
}

function abrirP(id) {
    protoAtual = protos.find(p => p.id === id);
    if (!protoAtual) return;
    const p = protoAtual;
    const s = SMAP[p.status] || { label: p.status };
    t('mpId',       '#' + p.id);
    t('mpStatus',   s.label);
    t('mpInicio',   fmt(p.dataInicio));
    t('mpEnc',      fmt(p.dataEncerramento));
    t('mpCliente',  p.nomeCliente || p.cliente?.usuario?.nome);
    t('mpEquip', p.modeloEquipamento);
    t('mpProblema', p.tipoProblema || p.problema?.tipoProblema);
    t('mpSolucao',  p.tipoSolucao || p.solucao?.tipoSolucao || p.solucaoTexto);
    t('mpObs',      p.observacao);
    document.getElementById('mpSelectStatus').value = p.status || 'aberto';

    // Mostrar/ocultar campo de solu&ccedil;&atilde;o baseado no status selecionado
    toggleSolucaoProto(p.status);

    document.getElementById('mpSolucaoInput').value = p.tipoSolucao || p.solucaoTexto || '';
    document.getElementById('mpAcoes').style.display = p.status === 'fechado' ? 'none' : 'block';

    const fb = p.feedback || p.avaliacao;
    const fbBox = document.getElementById('mpFeedbackBox');
    if (fb) {
        fbBox.style.display = 'block';
        const nota = fb.nota || fb.avaliacao || fb.rating || 0;
        t('mpFeedbackNota', nota + '/5');
        document.getElementById('mpFeedbackStars').innerHTML =
            Array.from({length:5},(_,i)=>`<i class="bi bi-star${i<nota?'-fill':''}"></i>`).join('');
        t('mpFeedbackTxt', fb.comentario || fb.texto || '');
    } else {
        fbBox.style.display = 'none';
    }
    am('modalProtocolo');
}

function toggleSolucaoProto(status) {
    const box = document.getElementById('mpSolucaoBox');
    if (!box) return;
    // S&oacute; mostra campo de solu&ccedil;&atilde;o quando status &eacute; fechado
    box.style.display = status === 'fechado' ? 'block' : 'none';
    const input = document.getElementById('mpSolucaoInput');
    if (input) input.required = (status === 'fechado');
}

document.getElementById('mpSelectStatus')?.addEventListener('change', function () {
    toggleSolucaoProto(this.value);
});
document.getElementById('npStatus').addEventListener('change', function () {
    document.getElementById('npSolucaoBox').style.display = this.value === 'fechado' ? 'block' : 'none';
});

async function salvarStatusP() {
    if (!protoAtual) return;
    const novoStatus = document.getElementById('mpSelectStatus').value;
    const solucao    = document.getElementById('mpSolucaoInput')?.value.trim();

    // S&oacute; exige solu&ccedil;&atilde;o ao fechar (status fechado)
    if (novoStatus === 'fechado' && !solucao) {
        msg('danger','Para encerrar o protocolo, descreva a solu&ccedil;&atilde;o encontrada.');
        return;
    }
    try {
        await atualizarStatusProtocolo(protoAtual.id, novoStatus, solucao);
        syncChannel.postMessage({ tipo: 'protocolo-atualizado', dados: { id: protoAtual.id } });
        msg('success', `Status do Protocolo #${protoAtual.id} atualizado!`);
        fm('modalProtocolo');
        carregarProtocolos();
    } catch(e) { msg('danger', e.message || 'Erro ao atualizar status.'); }
}

function gerarOSdoP() {
    fm('modalProtocolo');
    abrirModalNovaOS(protoAtual);
}

let novoProtoCliente = null;

async function abrirModalNovoProtocolo(clientePre) {
    novoProtoCliente = null;

    // Limpar todos os campos
    document.getElementById('npBuscaCliente').value = '';
    document.getElementById('npClienteId').value = '';
    document.getElementById('npClientePreview').style.display = 'none';
    document.getElementById('npEquipamentos').innerHTML = '';
    document.getElementById('npObs').value = '';
    document.getElementById('npBuscaResultados').innerHTML = '';
    document.getElementById('npBuscaResultados').style.display = 'none';
    document.getElementById('npStatus').value = 'aberto';
    document.getElementById('npSolucao').value = '';
    document.getElementById('npSolucaoBox').style.display = 'none';

    // Popular select de problemas
    const selProb = document.getElementById('npProblema');
    selProb.innerHTML = '<option value="">Carregando problemas...</option>';
    try {
        const problemas = await listarProblemas();
        selProb.innerHTML = '<option value="">Selecione o problema...</option>' +
            problemas.map(p => `<option value="${p.id}">${esc(p.tipoProblema)}</option>`).join('');
    } catch(e) {
        selProb.innerHTML = '<option value="">Erro ao carregar problemas</option>';
    }

    document.getElementById('npSucesso').style.display = 'none';
    document.getElementById('npForm').style.display = 'block';
    document.getElementById('npFooter').style.display = 'flex';

    if (!clientes.length) {
        try { clientes = await listarClientes(); } catch(e) {}
    }

    if (clientePre) {
        await selecionarClienteNovoProto(clientePre.id, clientePre.usuario?.nome || '', clientePre.usuario?.email || '');
        document.getElementById('npBuscaCliente').value = clientePre.usuario?.nome || '';
    }

    am('modalNovoProtocolo');
}

// ══════════════════════════════════════════════════════════════════
//  EVENT LISTENER CRITICO: input de busca de cliente no novo protocolo
//  Filtra clientes em tempo real conforme o usuario digita
// ══════════════════════════════════════════════════════════════════
document.getElementById('npBuscaCliente').addEventListener('input', function () {
    const texto = this.value;
    const div = document.getElementById('npBuscaResultados');
    const q = texto.toLowerCase().trim();

    // Limpa selecao anterior se o campo foi esvaziado
    if (!q) {
        novoProtoCliente = null;
        document.getElementById('npClienteId').value = '';
        document.getElementById('npClientePreview').style.display = 'none';
        document.getElementById('npEquipamentos').innerHTML = '';
        document.getElementById('npEquip').innerHTML = '<option value="">&mdash; selecione um cliente primeiro &mdash;</option>';
        div.innerHTML = '';
        div.style.display = 'none';
        return;
    }

    // Garante que temos clientes carregados
    if (!clientes.length) {
        div.innerHTML = '<div style="padding:10px 14px;font-size:12px;color:var(--color-muted)">Carregando clientes...</div>';
        div.style.display = 'block';
        return;
    }

    // Filtra clientes por nome, email ou CPF
    const filtrados = clientes.filter(c => {
        const nome = (c.usuario?.nome || '').toLowerCase();
        const email = (c.usuario?.email || '').toLowerCase();
        const cpf = (c.usuario?.cpf || '').replace(/\\D/g, '');
        const qClean = q.replace(/\\D/g, '');

        return nome.includes(q) ||
               email.includes(q) ||
               (qClean && cpf.includes(qClean));
    }).slice(0, 8); // maximo 8 resultados

    if (!filtrados.length) {
        div.innerHTML = '<div style="padding:10px 14px;font-size:12px;color:var(--color-muted)">Nenhum cliente encontrado.</div>';
        div.style.display = 'block';
        return;
    }

    div.innerHTML = filtrados.map(c => `
        <div class="autocomplete-item" style="padding:10px 14px;cursor:pointer;border-bottom:1px solid var(--color-border);font-size:13px;transition:background .15s"
             onmouseover="this.style.background='var(--color-bg)'"
             onmouseout="this.style.background=''"
             onclick="selecionarClienteNovoProto(${c.id}, '${esc(c.usuario?.nome || '')}', '${esc(c.usuario?.email || '')}')">
            <strong>${esc(c.usuario?.nome || 'Sem nome')}</strong><br>
            <span style="font-size:11px;color:var(--color-muted)">
                ${esc(c.usuario?.email || '')} &middot; CPF: ${esc(c.usuario?.cpf || '')}
            </span>
        </div>
    `).join('');

    div.style.display = 'block';
});

// ── Selecionar cliente: mostra apenas informacoes do cliente ──
async function selecionarClienteNovoProto(id, nome, email) {
    novoProtoCliente = clientes.find(c => c.id === id);
    if (!novoProtoCliente) return;

    document.getElementById('npClienteId').value = id;
    document.getElementById('npBuscaCliente').value = nome;
    document.getElementById('npBuscaResultados').style.display = 'none';

    const c = novoProtoCliente;
    const u = c?.usuario || {};
    const endereco = [c?.rua, c?.numero, c?.bairro, c?.cidade, c?.estado].filter(Boolean).join(', ');

    // Preview do cliente: e-mail, telefone, endereco
    document.getElementById('npPvEmail').textContent = u.email || '&mdash;';
    document.getElementById('npPvTel').textContent = u.telefone || '&mdash;';
    document.getElementById('npPvEnd').textContent = endereco || '&mdash;';

    // Carregar equipamentos do cliente
    const divEq = document.getElementById('npEquipamentos');
    divEq.innerHTML = '<span style="color:var(--color-muted);font-size:12px">Carregando equipamentos...</span>';

    try {
        const equips = u.email ? await meusEquipamentos(u.email) : [];
        if (!equips.length) {
            divEq.innerHTML = '<span style="color:var(--color-muted);font-size:12px">Nenhum equipamento cadastrado.</span>';
        } else {
            divEq.innerHTML = equips.map(eq =>
                `<div style="font-size:12px;padding:3px 0">${esc(eq.modelo)} &middot; ${esc(eq.tipo)}${eq.marca ? ' &middot; '+eq.marca : ''}</div>`
            ).join('');
        }
    } catch(e) {
        divEq.innerHTML = '<span style="color:var(--color-muted);font-size:12px">Nao foi possivel carregar equipamentos.</span>';
    }

    document.getElementById('npClientePreview').style.display = 'block';
}

// ── Fechar autocomplete ao clicar fora ──
document.addEventListener('click', e => {
    if (!e.target.closest('#npBuscaCliente') && !e.target.closest('#npBuscaResultados')) {
        const lista = document.getElementById('npBuscaResultados');
        if (lista) lista.style.display = 'none';
    }
});

// ── Salvar novo protocolo ──
async function salvarNovoProtocolo() {
    if (!novoProtoCliente) { msg('danger','Selecione um cliente.'); return; }
    const idProblema = document.getElementById('npProblema').value;
    if (!idProblema) { msg('danger','Selecione o problema.'); return; }

    const status  = document.getElementById('npStatus').value;
    const solucao = document.getElementById('npSolucao').value.trim();

    if (status === 'fechado' && !solucao) {
        msg('danger','Para encerrar o protocolo, informe a solução.');
        return;
    }

    const btn = btnLoading('btnSalvarProto','Salvando...');
    try {
        const idEquip = novoProtoCliente?.equipamentos?.[0]?.id || null;
        const dados = {
            idCliente:     novoProtoCliente.id,
            idProblema:    parseInt(idProblema),
            idEquipamento: idEquip ? parseInt(idEquip) : null,
            idUsuario:     usuario.id,
            tipoSolucao:   solucao || null,
            status,
            observacao:    document.getElementById('npObs').value.trim() || null,
        };
        const resposta = await criarProtocolo(dados);
        syncChannel.postMessage({ tipo: 'protocolo-criado', dados: { id: resposta?.id } });

        document.getElementById('npSucesso').style.display = 'block';
        document.getElementById('npForm').style.display    = 'none';
        document.getElementById('npFooter').style.display  = 'none';
        t('npSucessoDetalhe', `Protocolo #${resposta?.id || ''} criado com sucesso!`);

        setTimeout(() => {
            fm('modalNovoProtocolo');
            msg('success',`Protocolo #${resposta?.id||''} criado!`);
            carregarProtocolos();
        }, 2000);
    } catch(e) {
        msg('danger', e.message || 'Erro ao criar protocolo.');
    } finally {
        btnReset(btn,'Criar');
    }
}
// ══════════════════════════════════════════════════════════════════
//  ORDENS DE SERVICO
// ══════════════════════════════════════════════════════════════════
let todasOrdens = [];
let ordemAtual  = null;

function renderOrdens(lista) {
    const div = document.getElementById('listaOrdens');
    if (!lista.length) { div.innerHTML = emptyHTML('bi-clipboard-x','Nenhuma OS encontrada.'); return; }
    div.innerHTML = lista.map(o => {
        const s = SMOS[o.statusOs] || { dot:'dot-blue', badge:'badge-blue', label: o.statusOs || '&mdash;' };
        return `<div class="diag-item">
            <div class="diag-dot ${s.dot}"></div>
            <div class="diag-info">
                <div class="diag-title">OS #${esc(o.id)}
                    <span style="font-size:11px;color:var(--color-muted);font-weight:400;margin-left:6px">Protocolo #${esc(o.idProtocolo)}</span>
                </div>
                <div class="diag-desc">${esc(o.nomeCliente)||'&mdash;'} &middot; ${esc(o.tipoProblema)||'&mdash;'}</div>
            </div>
            <div class="diag-meta" style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
                <div class="diag-date">${fmt(o.osInicio)}</div>
                <span class="diag-badge ${s.badge}">${s.label}</span>
                <button class="btn-top" style="font-size:11px;padding:4px 10px" onclick='abrirOS(${JSON.stringify(o)})'><i class="bi bi-info-circle"></i> Detalhes</button>
                <button class="btn-top btn-danger-soft" style="font-size:11px;padding:4px 10px" onclick="excluirOrdem(${o.id})"><i class="bi bi-trash"></i> Excluir</button>
            </div>
        </div>`;
    }).join('');
}

async function carregarOrdens() {
    const div = document.getElementById('listaOrdens');
    div.innerHTML = loadingHTML();
    try {
        todasOrdens = await listarOrdens();
        const totalEl = document.getElementById('totalOS');
        if (totalEl) totalEl.textContent = todasOrdens.length;
        renderOrdens(todasOrdens);
    } catch(e) { msg('danger', e.message || 'Erro ao carregar OS.'); div.innerHTML = ''; }
}

function filtrarOS(texto) {
    const q = texto.toLowerCase().trim();
    if (!q) { renderOrdens(todasOrdens); return; }
    renderOrdens(todasOrdens.filter(o =>
        String(o.id).includes(q) ||
        (o.nomeCliente  || '').toLowerCase().includes(q) ||
        (o.cpfCliente   || '').replace(/\\D/g,'').includes(q.replace(/\\D/g,'')) ||
        (o.tipoProblema || '').toLowerCase().includes(q) ||
        String(o.idProtocolo || '').includes(q)
    ));
}

async function excluirOrdem(id) {
    if (!confirm(`Excluir a OS #${id}?`)) return;
    try {
        await deletarOS(id);
        syncChannel.postMessage({ tipo: 'os-excluida', dados: { id } });
        msg('success','OS excluida.');
        carregarOrdens();
    } catch(e) { msg('danger', e.message || 'Erro ao excluir OS.'); }
}

function abrirOS(o) {
    ordemAtual = o;
    t('mosId',    '#' + o.id);
    t('mosP',     '#' + (o.idProtocolo || '&mdash;'));
    t('mosSt',    SMOS[o.statusOs]?.label || o.statusOs || '&mdash;');
    t('mosPer',   o.periodo === 'manha' ? 'Manha' : o.periodo === 'tarde' ? 'Tarde' : o.periodo || '&mdash;');
    t('mosIni',   fmt(o.osInicio));
    t('mosPrev',  fmt(o.dataPrevista));
    t('mosEncD',  fmt(o.osEncerramento));
    t('mosNome',  o.nomeCliente);
    t('mosTel',   o.telefoneCliente);
    t('mosEnd',   o.enderecoCompleto);
    t('mosEquip', o.nomeEquipamento);
    t('mosProb',  o.tipoProblema);
    t('mosTestes',o.testesFeitoS);
    document.getElementById('mosEncerrarBox').style.display = o.statusOs === 'encerrada' ? 'none' : 'block';
    document.getElementById('mosSolucaoEncerrar').value = '';
    am('modalOSDetalhe');
}

async function encerrarOSModal() {
    if (!ordemAtual) return;
    const solucao = document.getElementById('mosSolucaoEncerrar').value.trim();
    if (!solucao) { msg('danger','Descreva a solucao aplicada antes de encerrar a OS.'); return; }
    try {
        await encerrarOS(ordemAtual.id, solucao);
        syncChannel.postMessage({ tipo: 'os-atualizada', dados: { id: ordemAtual.id } });
        msg('success', `OS #${ordemAtual.id} encerrada com sucesso!`);
        fm('modalOSDetalhe');
        carregarOrdens();
    } catch(e) { msg('danger', e.message || 'Erro ao encerrar OS.'); }
}

// ── Modal Nova OS ──
let osClienteSelecionado = null;

function abrirModalNovaOS(protocolo) {
    document.getElementById('novaOSSucesso').style.display    = 'none';
    document.getElementById('novaOSForm').style.display       = 'block';
    document.getElementById('novaOSFooter').style.display     = 'flex';
    document.getElementById('novaOSBuscaCliente').value       = '';
    document.getElementById('novaOSBuscaResultados').style.display = 'none';
    document.getElementById('osProtocolosPendentes').style.display = 'none';
    document.getElementById('osSelectProtocolo').innerHTML = '<option value="">Selecione um protocolo...</option>';
    document.getElementById('novaOSTestes').value             = '';
    document.getElementById('novaOSPrevista').value           = '';
    document.getElementById('novaOSPeriodo').value            = '';
    document.getElementById('novaOSIdProtocolo').value        = '';
    document.getElementById('previewProtocolo').style.display = 'none';
    document.getElementById('vagasInfo').style.display        = 'none';
    osClienteSelecionado = null;

    if (protocolo) {
        document.getElementById('novaOSIdProtocolo').value = protocolo.id;
        preencherPreviewOS(protocolo);
    }
    am('modalNovaOS');
}

function filtrarClientesOS(texto) {
    const div = document.getElementById('novaOSBuscaResultados');
    const q = texto.toLowerCase().trim();
    if (!q) { div.style.display = 'none'; return; }

    // Primeiro tenta achar por ID do protocolo
    const protoPorId = protos.find(p => String(p.id) === q);
    if (protoPorId) {
        div.innerHTML = `
            <div style="padding:8px 12px;cursor:pointer;border-bottom:1px solid var(--color-border);font-size:13px"
                 onmouseover="this.style.background='var(--color-bg)'"
                 onmouseout="this.style.background=''"
                 onclick="selecionarProtocoloDireto(${protoPorId.id})">
                <strong>Protocolo #${esc(protoPorId.id)}</strong><br>
                <span style="font-size:11px;color:var(--color-muted)">${esc(protoPorId.nomeCliente || protoPorId.cliente?.usuario?.nome || '')} &middot; ${esc(protoPorId.tipoProblema || '')}</span>
            </div>`;
        div.style.display = 'block';
        return;
    }

    // Busca por nome ou CPF do cliente
    const filtrados = clientes.filter(c => {
        const nome = (c.usuario?.nome || '').toLowerCase();
        const cpf = (c.usuario?.cpf || '').toLowerCase();
        return nome.includes(q) || cpf.includes(q);
    });

    if (!filtrados.length) { div.style.display = 'none'; return; }
    div.innerHTML = filtrados.map(c => `
        <div style="padding:8px 12px;cursor:pointer;border-bottom:1px solid var(--color-border);font-size:13px"
             onmouseover="this.style.background='var(--color-bg)'"
             onmouseout="this.style.background=''"
             onclick="selecionarClienteOS(${c.id}, '${esc(c.usuario?.nome || '')}')">
            <strong>${esc(c.usuario?.nome || '')}</strong><br>
            <span style="font-size:11px;color:var(--color-muted)">CPF: ${esc(c.usuario?.cpf || '')}</span>
        </div>
    `).join('');
    div.style.display = 'block';
}

function selecionarProtocoloDireto(id) {
    const p = protos.find(x => x.id === id);
    if (!p) return;
    document.getElementById('novaOSBuscaCliente').value = `Protocolo #${p.id}`;
    document.getElementById('novaOSBuscaResultados').style.display = 'none';
    document.getElementById('novaOSIdProtocolo').value = p.id;
    preencherPreviewOS(p);
}

function selecionarClienteOS(id, nome) {
    osClienteSelecionado = clientes.find(c => c.id === id);
    document.getElementById('novaOSBuscaCliente').value = nome;
    document.getElementById('novaOSBuscaResultados').style.display = 'none';

    // Mostra protocolos pendentes do cliente
    const protsPendentes = protos.filter(p =>
        (p.idCliente || p.cliente?.id) === id &&
        (p.status === 'aberto' || p.status === 'em_analise')
    );

    const sel = document.getElementById('osSelectProtocolo');
    if (protsPendentes.length) {
        sel.innerHTML = '<option value="">Selecione um protocolo...</option>' +
            protsPendentes.map(p => `<option value="${p.id}">#${p.id} - ${esc(p.tipoProblema || p.problema?.tipoProblema || 'Sem descricao')}</option>`).join('');
        document.getElementById('osProtocolosPendentes').style.display = 'block';
    } else {
        sel.innerHTML = '<option value="">Nenhum protocolo pendente</option>';
        document.getElementById('osProtocolosPendentes').style.display = 'block';
    }
}

function selecionarProtocoloOS() {
    const id = parseInt(document.getElementById('osSelectProtocolo').value);
    if (!id) {
        document.getElementById('previewProtocolo').style.display = 'none';
        document.getElementById('novaOSIdProtocolo').value = '';
        return;
    }
    const p = protos.find(x => x.id === id);
    if (p) {
        document.getElementById('novaOSIdProtocolo').value = p.id;
        preencherPreviewOS(p);
    }
}

function preencherPreviewOS(p) {
    t('pvCliente',  p.nomeCliente  || p.cliente?.usuario?.nome);
    t('pvProblema', p.tipoProblema || p.problema?.tipoProblema);
    t('pvEquip',    p.nomeEquipamento || p.equipamento?.nome);
    t('pvSolucao',  p.tipoSolucao  || p.solucao?.tipoSolucao);
    t('pvObs',      p.observacao);
    document.getElementById('previewProtocolo').style.display = 'block';
}

// ══════════════════════════════════════════════════════════════════
//  CONTROLE DE VAGAS / GERAR OS
// ══════════════════════════════════════════════════════════════════
async function verificarVagas() {
    const data    = document.getElementById('novaOSPrevista').value;
    const periodo = document.getElementById('novaOSPeriodo').value;
    const infoDiv = document.getElementById('vagasInfo');
    const infoTxt = document.getElementById('vagasTexto');

    if (!data || !periodo) { infoDiv.style.display = 'none'; return; }

    infoDiv.style.display = 'flex';
    infoDiv.className     = 'vagas-info ok';
    infoTxt.textContent   = 'Verificando vagas...';

    try {
        const res = await consultarVagas(data, periodo);
        const disp = res.vagasDisponiveis ?? (res.vagasTotal - res.vagasUsadas);

        if (disp <= 0) {
            infoDiv.className   = 'vagas-info cheio';
            infoTxt.textContent = `Sem vagas disponíveis para ${periodo === 'manha' ? 'manhã' : 'tarde'} nesta data.`;
        } else if (disp === 1) {
            infoDiv.className   = 'vagas-info alerta';
            infoTxt.textContent = `Última vaga disponível — ${periodo === 'manha' ? 'manhã' : 'tarde'}.`;
        } else {
            infoDiv.className   = 'vagas-info ok';
            infoTxt.textContent = `${disp} vaga(s) disponível(is) — ${periodo === 'manha' ? 'manhã' : 'tarde'}.`;
        }
    } catch(e) {
        infoDiv.className   = 'vagas-info alerta';
        infoTxt.textContent = 'Não foi possível verificar as vagas.';
    }
}

async function salvarNovaOS() {
    const idP = parseInt(document.getElementById('novaOSIdProtocolo').value);
    if (!idP)  { msg('danger', 'Busque um protocolo antes de gerar a OS.'); return; }

    const testes  = document.getElementById('novaOSTestes').value.trim();
    const periodo = document.getElementById('novaOSPeriodo').value;
    const data    = document.getElementById('novaOSPrevista').value;

    if (!testes)  { msg('danger', 'Informe os testes realizados.'); return; }
    if (!periodo) { msg('danger', 'Selecione o período da visita.'); return; }
    if (!data)    { msg('danger', 'Informe a data prevista da visita.'); return; }

    try {
        const res  = await consultarVagas(data, periodo);
        const disp = res.vagasDisponiveis ?? (res.vagasTotal - res.vagasUsadas);
        if (disp <= 0) {
            msg('danger', 'Não há vagas disponíveis para este período. Escolha outra data ou período.');
            return;
        }
    } catch(e) {}

    const btn = document.getElementById('btnSalvarOS');
    btn.disabled = true;
    btn.innerHTML = `<span class="spinner-border spinner-border-sm"></span> Gerando...`;

    try {
        const resposta = await criarOrdemServico({
            idProtocolo: idP,
            testesFeitoS: testes,
            dataPrevista: data,
            periodo,
            statusOs: 'andamento',
        });
        syncChannel.postMessage({ tipo: 'os-criada', dados: { id: resposta?.id } });
        document.getElementById('novaOSForm').style.display   = 'none';
        document.getElementById('novaOSFooter').style.display = 'none';
        const suc = document.getElementById('novaOSSucesso');
        suc.style.display = 'block';
        t('novaOSSucessoDetalhe', `OS #${resposta?.id || ''} gerada! Fechando em instantes.`);
        setTimeout(() => {
            fm('modalNovaOS');
            msg('success', `OS #${resposta?.id || ''} gerada com sucesso!`);
            carregarOrdens();
        }, 2500);
    } catch(e) {
        msg('danger', e.message || 'Erro ao gerar OS.');
    } finally {
        btn.disabled = false;
        btn.innerHTML = `<i class="bi bi-check2"></i> Gerar OS`;
    }
}
// ══════════════════════════════════════════════════════════════════
//  ATENDENTES
// ══════════════════════════════════════════════════════════════════
let atendentes       = [];
let atendenteEditando = null;

async function carregarAtendentes() {
    const div = document.getElementById('listaAtendentes');
    div.innerHTML = loadingHTML();
    try {
        atendentes = await listarAtendentes();
        document.getElementById('totalAtendentes').textContent = atendentes.length;
        div.innerHTML = atendentes.length ? atendentes.map(renderAtendente).join('') : emptyHTML('bi-headset','Nenhum atendente.');
    } catch(e) { msg('danger', e.message || 'Erro ao carregar atendentes.'); div.innerHTML = ''; }
}

function renderAtendente(a) {
    const nome = a.nome || a.usuario?.nome || 'Sem nome';
    const av   = nome.split(' ').map(n => n[0]).slice(0,2).join('').toUpperCase();
    return `<div class="diag-item">
        <div class="avatar" style="width:36px;height:36px;font-size:13px;flex-shrink:0">${av}</div>
        <div class="diag-info">
            <div class="diag-title">${esc(nome)}</div>
            <div class="diag-desc">${esc(a.email || a.usuario?.email || '')} &middot; ${esc(a.telefone || a.usuario?.telefone || '')}</div>
        </div>
        <div class="diag-meta" style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
            <button class="btn-top" style="font-size:11px;padding:4px 10px" onclick="editarAtendente(${a.id})"><i class="bi bi-pencil"></i> Editar</button>
            <button class="btn-top btn-danger-soft" style="font-size:11px;padding:4px 10px" onclick="excluirAten(${a.id},'${esc(nome)}')"><i class="bi bi-trash"></i> Excluir</button>
        </div>
    </div>`;
}

function abrirModalNovoAtendente() {
    atendenteEditando = null;
    ['atenNome','atenEmail','atenSenha','atenTelefone'].forEach(id => { document.getElementById(id).value = ''; });
    document.getElementById('atenSenha').placeholder = 'Minimo 6 caracteres';
    document.getElementById('atenSucesso').style.display = 'none';
    document.getElementById('atenForm').style.display    = 'block';
    document.getElementById('atenFooter').style.display  = 'flex';
    document.getElementById('btnSalvarAtendente').innerHTML = `<i class="bi bi-check2"></i> Cadastrar`;
    am('modalNovoAtendente');
}

function editarAtendente(id) {
    const a = atendentes.find(x => x.id === id);
    if (!a) return;
    atendenteEditando = a.id;
    document.getElementById('atenNome').value      = a.nome      || a.usuario?.nome      || '';
    document.getElementById('atenEmail').value     = a.email     || a.usuario?.email     || '';
    document.getElementById('atenTelefone').value  = a.telefone  || a.usuario?.telefone  || '';
    document.getElementById('atenSenha').value     = '';
    document.getElementById('atenSenha').placeholder = 'Deixe em branco para manter a senha';
    document.getElementById('atenSucesso').style.display = 'none';
    document.getElementById('atenForm').style.display    = 'block';
    document.getElementById('atenFooter').style.display  = 'flex';
    document.getElementById('btnSalvarAtendente').innerHTML = `<i class="bi bi-check2"></i> Salvar`;
    am('modalNovoAtendente');
}

async function salvarAtendente() {
    const nome     = document.getElementById('atenNome').value.trim();
    const email    = document.getElementById('atenEmail').value.trim();
    const senha    = document.getElementById('atenSenha').value;
    const telefone = document.getElementById('atenTelefone').value;
    if (!nome || !email) { msg('danger','Preencha nome e e-mail.'); return; }
    if (!atendenteEditando && !senha) { msg('danger','Informe uma senha.'); return; }
    if (senha && senha.length < 6)   { msg('danger','Senha com minimo 6 caracteres.'); return; }

    const estaEditando = atendenteEditando;
    const btn = btnLoading('btnSalvarAtendente','Salvando...');
    try {
        const dados = { nome, email, telefone, ...(senha ? { senha } : {}) };
        estaEditando ? await atualizarAtendente(estaEditando, dados) : await cadastrarAtendente(dados);
        syncChannel.postMessage({ tipo: estaEditando ? 'atendente-atualizado' : 'atendente-cadastrado', dados: {} });
        document.getElementById('atenSucesso').style.display = 'block';
        document.getElementById('atenForm').style.display    = 'none';
        document.getElementById('atenFooter').style.display  = 'none';
        document.querySelector('#atenSucesso strong').textContent = estaEditando ? 'Atendente atualizado!' : 'Atendente cadastrado!';
        setTimeout(() => { fm('modalNovoAtendente'); msg('success',`Atendente ${estaEditando?'atualizado':'cadastrado'}!`); carregarAtendentes(); }, 2000);
    } catch(e) {
        msg('danger', e.message || 'Erro ao salvar atendente.');
    } finally { btnReset(btn, estaEditando ? 'Salvar' : 'Cadastrar'); }
}

async function excluirAten(id, nome) {
    if (!confirm(`Excluir o atendente "${nome}"?`)) return;
    try {
        await deletarAtendente(id);
        syncChannel.postMessage({ tipo: 'atendente-excluido', dados: { id } });
        msg('success','Atendente excluido.');
        carregarAtendentes();
    } catch(e) { msg('danger', e.message || 'Erro ao excluir atendente.'); }
}

// ══════════════════════════════════════════════════════════════════
//  HISTORICO
// ══════════════════════════════════════════════════════════════════
let histChartTempo = null;

function histTab(nome, btn) {
    document.getElementById('histGeral').style.display      = nome === 'geral'      ? 'block' : 'none';
    document.getElementById('histIndividual').style.display = nome === 'individual' ? 'block' : 'none';
    document.querySelectorAll('#histTabBar .tab-btn').forEach(b => b.classList.remove('active'));
    if (btn) btn.classList.add('active');
}

async function carregarHistorico() {
    if (!protos.length)   { try { protos   = await listarProtocolos(); } catch(e) {} }
    if (!clientes.length) { try { clientes = await listarClientes();   } catch(e) {} }
    renderHistGeral();
    preencherSelectHistCliente();
}

function renderHistGeral() {
    const tbody = document.getElementById('histGeralBody');
    if (!protos.length) {
        tbody.innerHTML = `<tr><td colspan="6">${emptyHTML('bi-inbox','Nenhuma ocorrencia.')}</td></tr>`;
    } else {
        tbody.innerHTML = [...protos].reverse().map(p => {
            const s = SMAP[p.status] || { badge:'badge-blue', label: p.status };
            return `<tr>
                <td style="font-weight:600">#${esc(p.id)}</td>
                <td>${esc(p.tipoProblema || p.problema?.tipoProblema || '&mdash;')}</td>
                <td>${esc(p.nomeCliente || p.cliente?.usuario?.nome || '&mdash;')}</td>
                <td>${esc(p.observacao || '&mdash;')}</td>
                <td><span class="diag-badge ${s.badge}">${s.label}</span></td>
                <td>${fmt(p.dataInicio)}</td>
            </tr>`;
        }).join('');
    }

    const porMes = {};
    protos.forEach(p => {
        if (!p.dataInicio) return;
        const mes = new Date(p.dataInicio).toLocaleDateString('pt-BR',{month:'short',year:'2-digit'});
        porMes[mes] = (porMes[mes] || 0) + 1;
    });
    const ctx = document.getElementById('chartHistTempo')?.getContext('2d');
    if (!ctx) return;
    if (histChartTempo) histChartTempo.destroy();
    histChartTempo = new Chart(ctx, {
        type:'line',
        data:{ labels:Object.keys(porMes), datasets:[{ label:'Protocolos', data:Object.values(porMes), fill:true, backgroundColor:'rgba(45,91,227,.1)', borderColor:'#2D5BE3', tension:.4, pointRadius:4, pointBackgroundColor:'#2D5BE3' }] },
        options:{ responsive:true, plugins:{ legend:{ display:false } }, scales:{ y:{ beginAtZero:true, ticks:{ stepSize:1 } } } }
    });
}

function preencherSelectHistCliente() {
    const sel = document.getElementById('histClienteSel');
    sel.innerHTML = '<option value="">Escolha um cliente...</option>';
    clientes.forEach(c => {
        const nome = c.usuario?.nome || 'Cliente #'+c.id;
        sel.innerHTML += `<option value="${c.id}">${esc(nome)}</option>`;
    });
}

function carregarHistIndividual() {
    const idCliente = parseInt(document.getElementById('histClienteSel').value);
    const div = document.getElementById('histIndividualResult');
    if (!idCliente) { div.innerHTML = ''; return; }
    const c   = clientes.find(x => x.id === idCliente);
    const pts = protos.filter(p => (p.idCliente || p.cliente?.id) === idCliente);
    if (!pts.length) { div.innerHTML = emptyHTML('bi-inbox','Nenhum protocolo para este cliente.'); return; }
    const nome = c?.usuario?.nome || 'Cliente';
    div.innerHTML = `
        <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:var(--radius-lg);overflow:hidden;margin-bottom:16px">
            <div style="padding:12px 16px;border-bottom:1px solid var(--color-border);font-weight:600;font-size:13px">
                <i class="bi bi-person-circle" style="color:var(--color-accent);margin-right:6px"></i>${esc(nome)} &mdash; ${pts.length} ocorrencia(s)
            </div>
            <table class="hist-table">
                <thead><tr><th>#</th><th>Problema</th><th>Status</th><th>Abertura</th><th>Encerramento</th></tr></thead>
                <tbody>${pts.map(p => {
                    const s = SMAP[p.status] || { badge:'badge-blue', label: p.status };
                    return `<tr>
                        <td style="font-weight:600">#${esc(p.id)}</td>
                        <td>${esc(p.tipoProblema || p.problema?.tipoProblema || '&mdash;')}</td>
                        <td><span class="diag-badge ${s.badge}">${s.label}</span></td>
                        <td>${fmt(p.dataInicio)}</td>
                        <td>${fmt(p.dataEncerramento)}</td>
                    </tr>`;
                }).join('')}</tbody>
            </table>
        </div>`;
}

// ── Init ─────────────────────────────────────────────
carregarProtocolos();
carregarClientes();
carregarOrdens();
carregarAtendentes();
