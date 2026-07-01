// ══════════════════════════════════════════════════════════════════
//  SESSÃO
// ══════════════════════════════════════════════════════════════════
const usuario = JSON.parse(localStorage.getItem('usuario') || 'null');
if (!usuario) { window.location.href = 'login.html';}
if (usuario.perfil === 'cliente') window.location.href = 'cliente.html';

const ini = usuario.nome?.split(' ').map(n => n[0]).slice(0,2).join('').toUpperCase() || '?';
document.getElementById('nomeUsuario').textContent   = usuario.nome;
document.getElementById('nomeSidebar').textContent   = usuario.nome;
document.getElementById('avatarSidebar').textContent = ini;

function sair() { localStorage.clear(); window.location.href = 'login.html'; }

// ══════════════════════════════════════════════════════════════════
//  BROADCASTCHANNEL — Sincronização entre abas
// ══════════════════════════════════════════════════════════════════
const syncChannel = new BroadcastChannel('helpnet-sync');

syncChannel.addEventListener('message', (event) => {
    const msg = event.data;
    if (!msg) return;

    if (msg.tipo === 'equipamento-cadastrado' || msg.tipo === 'equipamento-excluido' || msg.tipo === 'equipamento-atualizado') {
        if (clienteAtual && msg.dados?.email === clienteAtual.usuario?.email) {
            recarregarEquipamentosCliente();
        }
        const secCli = document.getElementById('secaoClientes');
        if (secCli && secCli.style.display !== 'none') {
            carregarClientes();
        }
    }

    if (msg.tipo === 'cliente-cadastrado' || msg.tipo === 'cliente-atualizado' || msg.tipo === 'cliente-excluido') {
        const secCli = document.getElementById('secaoClientes');
        if (secCli && secCli.style.display !== 'none') {
            carregarClientes();
        }
    }

    if (msg.tipo === 'protocolo-atualizado' || msg.tipo === 'protocolo-criado' || msg.tipo === 'protocolo-excluido') {
        const secProto = document.getElementById('secaoProtocolos');
        if (secProto && secProto.style.display !== 'none') {
            carregarProtocolos();
        }
        const secInicio = document.getElementById('secaoInicio');
        if (secInicio && secInicio.style.display !== 'none') {
            carregarProtocolos();
        }
    }

    if (msg.tipo === 'os-atualizada' || msg.tipo === 'os-criada' || msg.tipo === 'os-excluida') {
        const secOrdens = document.getElementById('secaoOrdens');
        if (secOrdens && secOrdens.style.display !== 'none') {
            carregarOrdens();
        }
    }
});

async function recarregarEquipamentosCliente() {
    if (!clienteAtual || !clienteAtual.usuario?.email) return;
    try {
        const equips = await meusEquipamentos(clienteAtual.usuario.email);
        clienteAtual.equipamentos = equips;
        document.getElementById('mcQtdEquip').textContent = equips.length;
        renderEquipamentos(equips, true);
    } catch(e) {
        console.warn('Erro ao recarregar equipamentos:', e);
    }
}

// ══════════════════════════════════════════════════════════════════
//  HELPERS
// ══════════════════════════════════════════════════════════════════
function t(id, v)  { const e = document.getElementById(id); if (e) e.textContent = v || '—'; }
function v(id)     { return document.getElementById(id)?.value || ''; }

// Fix timezone issue: use UTC methods to avoid off-by-one day
function fmt(d) {
    if (!d) return '—';
    const date = new Date(d);
    const day = String(date.getUTCDate()).padStart(2, '0');
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const year = date.getUTCFullYear();
    return `${day}/${month}/${year}`;
}

function fmtInputDate(d) {
    if (!d) return '';
    const date = new Date(d);
    const day = String(date.getUTCDate()).padStart(2, '0');
    const month = String(date.getUTCMonth() + 1).padStart(2, '0');
    const year = date.getUTCFullYear();
    return `${year}-${month}-${day}`;
}

function esc(x)    { const d = document.createElement('span'); d.textContent = x ?? ''; return d.innerHTML; }

function msg(tipo, texto) {
    const d = document.createElement('div');
    d.className = `alert alert-${tipo} alert-dismissible`;
    d.innerHTML = `${esc(texto)}<button class="btn-close" onclick="this.parentElement.remove()">✕</button>`;
    const c = document.getElementById('mensagem');
    c.innerHTML = ''; c.appendChild(d);
    c.scrollIntoView({ behavior:'smooth', block:'start' });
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
        document.getElementById('cliTitulo').textContent = 'Cadastrar Cliente';
    }
    if (id === 'modalPerfil') {
        document.getElementById('perfilSucesso').style.display = 'none';
        document.getElementById('perfilForm').style.display    = 'block';
        document.getElementById('perfilFooter').style.display  = 'flex';
    }
}

document.querySelectorAll('.hn-modal-backdrop').forEach(m =>
    m.addEventListener('click', e => { if (e.target === m) m.classList.remove('open'); })
);

// ══════════════════════════════════════════════════════════════════
//  NAVEGAÇÃO
// ══════════════════════════════════════════════════════════════════
const SECOES  = ['Inicio','Protocolos','Ordens','Clientes'];
const TITULOS = { Inicio:'Início', Protocolos:'Protocolos', Ordens:'Ordens de Serviço', Clientes:'Clientes' };

function ir(nome, link) {
    const id = nome[0].toUpperCase() + nome.slice(1);
    SECOES.forEach(s => { const e = document.getElementById('secao'+s); if (e) e.style.display = 'none'; });
    const alvo = document.getElementById('secao'+id);
    if (alvo) alvo.style.display = 'block';
    document.getElementById('topbarTitle').textContent = TITULOS[id] || '';
    document.getElementById('mensagem').innerHTML = '';
    document.querySelectorAll('.sidebar-nav li').forEach(l => l.classList.remove('active'));
    if (link) link.closest('li').classList.add('active');
    if (nome === 'protocolos') carregarProtocolos();
    if (nome === 'clientes')   carregarClientes();
    if (nome === 'ordens')     carregarOrdens();
    return false;
}

// ══════════════════════════════════════════════════════════════════
//  PERFIL
// ══════════════════════════════════════════════════════════════════
// ── Perfil do Atendente ──
function abrirModalPerfil() {
    const u = JSON.parse(localStorage.getItem('usuario') || '{}');
    document.getElementById('perfilNome').value = u.nome || '';
    document.getElementById('perfilEmail').value = u.email || '';
    document.getElementById('perfilTelefone').value = u.telefone || '';
    document.getElementById('perfilSenha').value = '';
    document.getElementById('perfilSucesso').style.display = 'none';
    document.getElementById('perfilForm').style.display = 'block';
    document.getElementById('perfilFooter').style.display = 'flex';
    am('modalPerfil');
}

async function salvarPerfil() {
    const telefone = document.getElementById('perfilTelefone').value.trim();
    const senha    = document.getElementById('perfilSenha').value;

    if (!telefone) { msg('danger', 'Informe o telefone.'); return; }
    if (senha && senha.length < 6) { msg('danger', 'Senha deve ter no mínimo 6 caracteres.'); return; }

    const btn = btnLoading('btnSalvarPerfil', 'Salvando...');
    try {
        const u = JSON.parse(localStorage.getItem('usuario') || '{}');

        // Tenta todos os campos possíveis onde o backend pode ter gravado o ID
        const userId = u.id ?? u.idUsuario ?? u.idAtendente ?? u.usuario?.id;

        if (!userId) {
            msg('danger', 'Sessão inválida: ID não encontrado. Faça login novamente.');
            console.error('Objeto usuario no localStorage:', u);
            return;
        }

        const dados = { telefone, ...(senha ? { senha } : {}) };

        // Usa a função correta do api.js
        await atualizarAtendente(userId, dados);

        u.telefone = telefone;
        localStorage.setItem('usuario', JSON.stringify(u));

        document.getElementById('perfilSucesso').style.display = 'block';
        document.getElementById('perfilForm').style.display    = 'none';
        document.getElementById('perfilFooter').style.display  = 'none';
        setTimeout(() => {
            fm('modalPerfil');
            msg('success', 'Perfil atualizado com sucesso!');
        }, 2000);
    } catch(e) {
        msg('danger', e.message || 'Erro ao atualizar perfil.');
    } finally {
        btnReset(btn, 'Salvar');
    }
}

document.getElementById('perfilTelefone').addEventListener('input', function () {
    this.value = this.value.replace(/\D/g,'').replace(/^(\d{2})(\d)/,'($1) $2').replace(/(\d{5})(\d{1,4})$/,'$1-$2');
});
document.getElementById('protoStatus').addEventListener('change', function () {
    document.getElementById('protoSolucaoBox').style.display = this.value === 'fechado' ? 'block' : 'none';
});

// ══════════════════════════════════════════════════════════════════
//  CLIENTES
// ══════════════════════════════════════════════════════════════════
let clientes = [];
let clienteEditando = null;
let clienteAtual = null;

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
            <button class="btn-top" style="font-size:11px;padding:4px 10px" onclick="abrirC(${c.id})"><i class="bi bi-info-circle"></i> Mais informações</button>
            <button class="btn-top" style="font-size:11px;padding:4px 10px" onclick="editarCliente(${c.id})"><i class="bi bi-pencil"></i> Editar</button>
        </div>
    </div>`;
}

async function abrirC(id) {
    const c = clientes.find(x => x.id === id);
    if (!c) return;
    clienteAtual = c;
    const u    = c.usuario || {};
    const nome = u.nome || '—';
    const av   = nome.split(' ').map(n => n[0]).slice(0, 2).join('').toUpperCase();

    document.getElementById('mcAvatar').textContent = av;
    t('mcNome', nome); t('mcEmail', u.email); t('mcCpf', u.cpf); t('mcTel', u.telefone);
    t('mcCep', c.cep); t('mcUf', c.estado); t('mcCid', c.cidade);
    t('mcBai', c.bairro); t('mcRua', c.rua); t('mcNum', c.numero);
    t('mcComp', c.complemento || 'Não informado');

    const nProtoc = c.protocolos?.length ?? protos.filter(p => (p.idCliente || p.cliente?.id) === id).length;
    document.getElementById('mcQtdDiag').textContent  = nProtoc;
    document.getElementById('mcQtdEquip').textContent = '...';

    try {
        const equips = u.email ? await meusEquipamentos(u.email) : [];
        clienteAtual.equipamentos = equips;
        document.getElementById('mcQtdEquip').textContent = equips.length;
        renderEquipamentos(equips, true);
    } catch(e) {
        document.getElementById('mcQtdEquip').textContent = '0';
        renderEquipamentos([], true);
    }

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

function renderEquipamentos(equips, comAcoes = false) {
    const div = document.getElementById('mcEquipList');
    if (!equips || !equips.length) {
        div.innerHTML = `<div class="empty-state"><i class="bi bi-laptop"></i><p>Nenhum equipamento cadastrado.</p></div>`;
        return;
    }
    const ICONS = { roteador:'bi-router', ONU:'bi-router-fill' };
    div.innerHTML = equips.map(eq => `
        <div class="equip-item" style="display:flex;align-items:center;gap:12px;padding:10px 0;border-bottom:1px solid var(--color-border)">
            <i class="bi ${ICONS[eq.tipo] || 'bi-router'} equip-icon"></i>
            <div class="equip-info" style="flex:1">
                <div class="en" style="font-weight:600;font-size:13px">${esc(eq.modelo || 'Equipamento')}</div>
                <div class="es" style="font-size:12px;color:var(--color-muted)">${esc(eq.tipo || '')}${eq.marca ? ' · ' + eq.marca : ''}${eq.numeroSerie ? ' · SN: ' + eq.numeroSerie : ''}</div>
                <div class="es" style="font-size:12px;color:var(--color-muted)"><i class="bi bi-person"></i> ${esc(eq.cliente?.usuario?.nome || clienteAtual?.usuario?.nome || '—')}</div>
            </div>
            ${comAcoes ? `<div style="display:flex;gap:6px">
                <button class="btn-top" style="font-size:11px;padding:4px 8px" onclick="editarEquipamento(${eq.id})"><i class="bi bi-pencil"></i></button>
                <button class="btn-top" style="font-size:11px;padding:4px 8px;background:#D93B2B;color:white" onclick="excluirEquipamento(${eq.id})"><i class="bi bi-trash"></i></button>
            </div>` : ''}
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

function novoProtocoloDoCliente() {
    fm('modalCliente');
    if (clienteAtual) {
        abrirModalNovoProtocolo(clienteAtual);
    }
}

function abrirModalEquip() {
    document.getElementById('equipSucesso').style.display = 'none';
    document.getElementById('equipForm').style.display    = 'block';
    document.getElementById('equipFooter').style.display  = 'flex';
    ['eqModelo','eqSerial','eqMarca'].forEach(id => document.getElementById(id).value = '');
    document.getElementById('eqTipo').value = '';
    am('modalEquip');
}

async function salvarEquipamento() {
    const modelo = document.getElementById('eqModelo').value.trim();
    const tipo   = document.getElementById('eqTipo').value;
    if (!modelo) { msg('danger', 'Informe o modelo do equipamento.'); return; }
    if (!tipo)   { msg('danger', 'Selecione o tipo do equipamento.'); return; }

    const payload = {
        modelo, tipo,
        marca:       document.getElementById('eqMarca').value,
        numeroSerie: document.getElementById('eqSerial').value,
    };

    const btn = btnLoading('btnSalvarEquip', 'Salvando...');
    try {
        if (equipEditando) {
            await atualizarEquipamento(equipEditando, payload);
            syncChannel.postMessage({ tipo: 'equipamento-atualizado', dados: { email: clienteAtual?.usuario?.email } });
        } else {
            const email = clienteAtual?.usuario?.email;
            if (!email) throw new Error('Email do cliente não encontrado.');
            await registrarEquipamento(email, payload);
            syncChannel.postMessage({ tipo: 'equipamento-cadastrado', dados: { email } });
        }
        const equips = await meusEquipamentos(clienteAtual.usuario.email);
        clienteAtual.equipamentos = equips;
        document.getElementById('mcQtdEquip').textContent = equips.length;
        renderEquipamentos(equips, true);
        document.getElementById('equipForm').style.display    = 'none';
        document.getElementById('equipFooter').style.display  = 'none';
        document.getElementById('equipSucesso').style.display = 'block';
        setTimeout(() => { fm('modalEquip'); equipEditando = null; }, 2000);
    } catch(e) {
        msg('danger', e.message || 'Erro ao salvar equipamento.');
    } finally {
        btnReset(btn, equipEditando ? 'Salvar' : 'Cadastrar');
    }
}

async function editarEquipamento(id) {
    const eq = clienteAtual?.equipamentos?.find(e => e.id === id);
    if (!eq) return;
    equipEditando = eq.id;
    document.getElementById('eqModelo').value  = eq.modelo      || '';
    document.getElementById('eqTipo').value    = eq.tipo        || '';
    document.getElementById('eqMarca').value   = eq.marca       || '';
    document.getElementById('eqSerial').value  = eq.numeroSerie || '';
    document.getElementById('equipSucesso').style.display = 'none';
    document.getElementById('equipForm').style.display    = 'block';
    document.getElementById('equipFooter').style.display  = 'flex';
    document.getElementById('btnSalvarEquip').innerHTML   = `<i class="bi bi-check2"></i> Salvar`;
    am('modalEquip');
}

async function excluirEquipamento(id) {
    if (!confirm('Tem certeza que deseja excluir este equipamento?')) return;
    try {
        await deletarEquipamento(id);
        syncChannel.postMessage({ tipo: 'equipamento-excluido', dados: { id, email: clienteAtual?.usuario?.email } });
        msg('success', 'Equipamento excluído com sucesso!');
        recarregarEquipamentosCliente();
    } catch(e) {
        msg('danger', e.message || 'Erro ao excluir equipamento.');
    }
}

function abrirModalNovoCliente() {
    clienteEditando = null;
    ['cliNome','cliEmail','cliSenha','cliTelefone','cliCpf','cliCep','cliEstado','cliCidade','cliBairro','cliRua','cliNumero','cliComplemento']
        .forEach(id => document.getElementById(id).value = '');
    document.getElementById('cliSenha').placeholder = 'Mínimo 6 caracteres';
    document.getElementById('cliSucesso').style.display = 'none';
    document.getElementById('cliForm').style.display    = 'block';
    document.getElementById('cliFooter').style.display    = 'flex';
    document.getElementById('btnSalvarCliente').innerHTML = `<i class="bi bi-check2"></i> Cadastrar`;
    document.getElementById('cliTitulo').textContent = 'Cadastrar Cliente';
    am('modalNovoCliente');
}

function editarCliente(id) {
    const c = clientes.find(x => x.id === id);
    if (!c) return;
    clienteEditando = c.id;
    const campos = {
        cliNome: c.usuario?.nome,
        cliEmail: c.usuario?.email,
        cliTelefone: c.usuario?.telefone,
        cliCpf: c.usuario?.cpf,
        cliCep: c.cep,
        cliEstado: c.estado,
        cliCidade: c.cidade,
        cliBairro: c.bairro,
        cliRua: c.rua,
        cliNumero: c.numero,
        cliComplemento: c.complemento
    };
    Object.entries(campos).forEach(([id, val]) => { document.getElementById(id).value = val || ''; });
    document.getElementById('cliSenha').value = '';
    document.getElementById('cliSenha').placeholder = 'Deixe em branco para manter a senha atual';
    document.getElementById('cliSucesso').style.display = 'none';
    document.getElementById('cliForm').style.display    = 'block';
    document.getElementById('cliFooter').style.display    = 'flex';
    document.getElementById('btnSalvarCliente').innerHTML = `<i class="bi bi-check2"></i> Salvar`;
    document.getElementById('cliTitulo').textContent = 'Editar Cliente';
    am('modalNovoCliente');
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
        syncChannel.postMessage({ tipo: clienteEditando ? 'cliente-atualizado' : 'cliente-cadastrado', dados: {} });

        document.getElementById('cliSucesso').style.display = 'block';
        document.getElementById('cliForm').style.display    = 'none';
        document.getElementById('cliFooter').style.display  = 'none';
        document.querySelector('#cliSucesso strong').textContent = estaEditando ? 'Cliente atualizado com sucesso!' : 'Cliente cadastrado com sucesso!';

        setTimeout(() => {
            fm('modalNovoCliente');
            msg('success', `Cliente ${nome} ${estaEditando ? 'atualizado' : 'cadastrado'} com sucesso!`);
            carregarClientes();
        }, 2000);
    } catch (e) {
        msg('danger', e.message || 'Erro ao salvar cliente.');
    } finally {
        btnReset(btn, estaEditando ? 'Salvar' : 'Cadastrar');
    }
}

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

// ══════════════════════════════════════════════════════════════════
//  PROTOCOLOS
// ══════════════════════════════════════════════════════════════════
let protos = [];
let protoAtual = null;
let protoClienteSelecionado = null;

const SMAP = {
    fechado:    { dot:'dot-green', badge:'badge-green', label:'Resolvido'   },
    em_analise: { dot:'dot-amber', badge:'badge-amber', label:'Em análise'  },
    aberto:     { dot:'dot-blue',  badge:'badge-blue',  label:'Aberto'      },
};

function renderProtos(lista) {
    const div = document.getElementById('listaProtocolos');
    if (!lista.length) {
        div.innerHTML = `<div class="empty-state"><i class="bi bi-inbox"></i><p>Nenhum protocolo.</p></div>`;
        return;
    }
    div.innerHTML = lista.map(p => {
        const s = SMAP[p.status] || { dot:'dot-blue', badge:'badge-blue', label: p.status };
        return `<div class="diag-item">
            <div class="diag-dot ${s.dot}"></div>
            <div class="diag-info">
                <div class="diag-title">Protocolo #${esc(p.id)}
                    <span style="font-size:11px;color:var(--color-muted);font-weight:400;margin-left:6px">${esc(p.nomeCliente || p.cliente?.usuario?.nome || '')}</span>
                </div>
                <div class="diag-desc">${esc(p.tipoProblema || p.problema?.tipoProblema || p.observacao) || 'Sem descrição'}</div>
            </div>
            <div class="diag-meta" style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
                <div class="diag-date">${fmt(p.dataInicio)}</div>
                <span class="diag-badge ${s.badge}">${s.label}</span>
                <button class="btn-top" style="font-size:11px;padding:4px 10px" onclick="abrirP(${p.id})">
                    <i class="bi bi-info-circle"></i> Detalhes
                </button>
            </div>
        </div>`;
    }).join('');
}

async function carregarProtocolos() {
    const div = document.getElementById('listaProtocolos');
    div.innerHTML = `<div class="empty-state"><i class="bi bi-hourglass-split"></i><p>Carregando...</p></div>`;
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
                            <div class="diag-desc">${esc(p.tipoProblema || p.observacao) || 'Sem observação'}</div>
                        </div>
                        <div class="diag-meta">
                            <div class="diag-date">${fmt(p.dataInicio)}</div>
                            <span class="diag-badge ${s.badge}">${s.label}</span>
                        </div>
                    </div>`;
                }).join('')
                : `<div class="empty-state"><i class="bi bi-inbox"></i><p>Nenhum protocolo ainda.</p></div>`;
        }
    } catch(e) {
        msg('danger', e.message || 'Erro ao carregar protocolos.');
        div.innerHTML = '';
    }
}

function filtrarStatus(status, btn) {
    document.querySelectorAll('.filter-bar .btn-top').forEach(b => b.classList.remove('af'));
    if (btn) btn.classList.add('af');
    renderProtos(status === 'todos' ? protos : protos.filter(p => p.status === status));
}

function filtrarProtocolos(texto) {
    const q = texto.toLowerCase().trim();
    if (!q) {
        renderProtos(protos);
        return;
    }
    const filtrados = protos.filter(p => {
        const nome = (p.nomeCliente || p.cliente?.usuario?.nome || '').toLowerCase();
        const cpf = (p.cliente?.usuario?.cpf || '').toLowerCase();
        const problema = (p.tipoProblema || p.problema?.tipoProblema || '').toLowerCase();
        return nome.includes(q) || cpf.includes(q) || problema.includes(q) || String(p.id).includes(q);
    });
    renderProtos(filtrados);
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
    t('mpSolucao',  p.tipoSolucao  || p.solucao?.tipoSolucao);
    t('mpObs',      p.observacao);
    document.getElementById('mpSelectStatus').value = p.status || 'aberto';
    document.getElementById('mpAcoes').style.display = p.status === 'fechado' ? 'none' : 'block';

    // Show solution input when status is being changed to fechado
    document.getElementById('mpSelectStatus').onchange = function() {
        const solBox = document.getElementById('mpSolucaoBox');
        if (this.value === 'fechado') {
            solBox.style.display = 'block';
        } else {
            solBox.style.display = 'none';
        }
    };
    document.getElementById('mpSolucaoBox').style.display = 'none';
    document.getElementById('mpSolucaoInput').value = '';

    const fb = p.feedback || p.avaliacao;
    const fbBox = document.getElementById('mpFeedbackBox');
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
    am('modalProtocolo');
}

async function salvarStatusP() {
    if (!protoAtual) return;
    const novoStatus = document.getElementById('mpSelectStatus').value;
    const solucao    = document.getElementById('mpSolucaoInput')?.value.trim();

    if (novoStatus === 'fechado' && !solucao) {
        msg('danger', 'Para encerrar o protocolo, a solução precisa estar preenchida.');
        return;
    }

    try {
        await atualizarStatusProtocolo(protoAtual.id, novoStatus, solucao);
        syncChannel.postMessage({ tipo: 'protocolo-atualizado', dados: { id: protoAtual.id } });
        msg('success', `Status do Protocolo #${protoAtual.id} atualizado!`);
        fm('modalProtocolo');
        carregarProtocolos();
    } catch(e) {
        msg('danger', e.message || 'Erro ao atualizar status.');
    }
}

function gerarOSdoP() {
    fm('modalProtocolo');
    abrirModalNovaOS(protoAtual);
}

// ── Novo Protocolo ──
function abrirModalNovoProtocolo(clientePreSelecionado = null) {
    protoClienteSelecionado = null;

    document.getElementById('protoSucesso').style.display = 'none';
    document.getElementById('protoForm').style.display = 'block';
    document.getElementById('protoFooter').style.display = 'flex';

    document.getElementById('protoBuscaCliente').value = '';
    document.getElementById('protoCliente').value = '';

    document.getElementById('protoBuscaResultados').style.display = 'none';
    document.getElementById('protoClientePreview').style.display = 'none';


    // limpa preview de equipamentos
        const divEq = document.getElementById('protoEquipamentos');
        if (divEq) divEq.innerHTML = '';

    // reseta status e solução
    document.getElementById('protoStatus').value = 'aberto';
    document.getElementById('protoSolucaoBox').style.display = 'none';
    document.getElementById('protoSolucao').value = '';



    // carrega problemas
    const problema = document.getElementById('protoProblema');

    if (problema) {
        problema.innerHTML =
        '<option value="">Carregando problemas...</option>';
        listarProblemas()
        .then(problemas => {

            problema.innerHTML =
            '<option value="">Selecione o problema...</option>' +
            problemas.map(p =>
                `<option value="${p.id}">
                    ${p.tipoProblema}
                </option>`
            ).join('');
        })
        .catch(() => {
            problema.innerHTML =
            '<option value="">Erro ao carregar problemas</option>';

        });
    }


    document.getElementById('protoSolucao').value = '';
    document.getElementById('protoStatus').value = 'aberto';
    document.getElementById('protoObs').value = '';

    if (clientePreSelecionado) {
        selecionarClienteProto(
            clientePreSelecionado.id,
            clientePreSelecionado.usuario?.nome || '',
            clientePreSelecionado.usuario?.email || ''
        );
        document.getElementById('protoBuscaCliente').value =
        clientePreSelecionado.usuario?.nome || '';
    }
    am('modalNovoProtocolo');
}

function filtrarClientesProto(texto) {
    const div = document.getElementById('protoBuscaResultados');
    const q = texto.toLowerCase().trim();
    if (!q) { div.style.display = 'none'; return; }
    const filtrados = clientes.filter(c => {
        const nome = (c.usuario?.nome || '').toLowerCase();
        const email = (c.usuario?.email || '').toLowerCase();
        const cpf = (c.usuario?.cpf || '').toLowerCase();
        return nome.includes(q) || email.includes(q) || cpf.includes(q);
    });
    if (!filtrados.length) { div.style.display = 'none'; return; }
    div.innerHTML = filtrados.map(c => `
        <div style="padding:8px 12px;cursor:pointer;border-bottom:1px solid var(--color-border);font-size:13px"
             onmouseover="this.style.background='var(--color-bg)'"
             onmouseout="this.style.background=''"
             onclick="selecionarClienteProto(${c.id}, '${esc(c.usuario?.nome || '')}', '${esc(c.usuario?.email || '')}')">
            <strong>${esc(c.usuario?.nome || '')}</strong><br>
            <span style="font-size:11px;color:var(--color-muted)">${esc(c.usuario?.email || '')} · CPF: ${esc(c.usuario?.cpf || '')}</span>
        </div>
    `).join('');
    div.style.display = 'block';
}

async function selecionarClienteProto(id, nome, email) {
    protoClienteSelecionado = clientes.find(c => c.id === id);
    document.getElementById('protoCliente').value = id;
    document.getElementById('protoBuscaCliente').value = nome;
    document.getElementById('protoBuscaResultados').style.display = 'none';

    const c = protoClienteSelecionado;
    const u = c?.usuario || {};
    const endereco = [c?.rua, c?.numero, c?.bairro, c?.cidade, c?.estado].filter(Boolean).join(', ');

    document.getElementById('pcEmail').textContent = u.email || '—';
    document.getElementById('pcTel').textContent = u.telefone || '—';
    document.getElementById('pcEnd').textContent = endereco || '—';
    document.getElementById('protoClientePreview').style.display = 'block';

    // Auto-carrega equipamentos do cliente (apenas exibição, sem seleção manual)
        const divEq = document.getElementById('protoEquipamentos');
        divEq.innerHTML = '<span style="color:var(--color-muted);font-size:12px">Carregando equipamentos...</span>';
        try {
            const equips = u.email ? await meusEquipamentos(u.email) : [];
            protoClienteSelecionado.equipamentos = equips;
            divEq.innerHTML = equips.length
                ? equips.map(eq => `<div style="font-size:12px;padding:3px 0">${esc(eq.modelo)} · ${esc(eq.tipo)}${eq.marca ? ' · '+eq.marca : ''}</div>`).join('')
                : '<span style="color:var(--color-muted);font-size:12px">Nenhum equipamento cadastrado.</span>';
        } catch(e) {
            divEq.innerHTML = '<span style="color:var(--color-muted);font-size:12px">Não foi possível carregar equipamentos.</span>';
        }
    }

async function salvarNovoProtocolo() {
    const idCliente = document.getElementById('protoCliente').value;
    const problema = document.getElementById('protoProblema').value.trim();
    const solucao = document.getElementById('protoSolucao').value.trim();
    const status = document.getElementById('protoStatus').value;
    const observacao = document.getElementById('protoObs').value.trim();

    if (!idCliente) { msg('danger', 'Selecione um cliente.'); return; }
    if (!problema) { msg('danger', 'Descreva o problema.'); return; }

    // Solution required only if status is fechado
    if (status === 'fechado' && !solucao) {
        msg('danger', 'Para encerrar o protocolo, informe a solução.');
        return;
    }

    const btn = btnLoading('btnSalvarProtocolo', 'Criando...');
    try {
        const idEquipamento = protoClienteSelecionado?.equipamentos?.[0]?.id || null;
        const dados = {
            idCliente: parseInt(idCliente),
            idEquipamento: idEquipamento ? parseInt(idEquipamento) : null,
            idProblema:parseInt(document.getElementById('protoProblema').value),
            tipoSolucao: solucao || null,
            status,
            idUsuario: usuario.id,
            observacao: observacao || null,
        };
        const resposta = await criarProtocolo(dados);
        syncChannel.postMessage({ tipo: 'protocolo-criado', dados: { id: resposta?.id } });

        document.getElementById('protoSucesso').style.display = 'block';
        document.getElementById('protoForm').style.display = 'none';
        document.getElementById('protoFooter').style.display = 'none';

        setTimeout(() => {
            fm('modalNovoProtocolo');
            msg('success', `Protocolo #${resposta?.id || ''} criado com sucesso!`);
            carregarProtocolos();
        }, 2000);
    } catch(e) {
        msg('danger', e.message || 'Erro ao criar protocolo.');
    } finally {
        btnReset(btn, 'Criar');
    }
}

// ══════════════════════════════════════════════════════════════════
//  ORDENS DE SERVIÇO
// ══════════════════════════════════════════════════════════════════
let todasOrdens  = [];
let ordemAtual   = null;
let equipEditando = null;
let osClienteSelecionado = null;

const SMOS = {
    aberta:       { dot:'dot-blue',  badge:'badge-blue',  label:'Aberta'        },
    andamento:    { dot:'dot-amber', badge:'badge-amber', label:'Em andamento'  },
    em_andamento: { dot:'dot-amber', badge:'badge-amber', label:'Em andamento'  },
    encerrada:    { dot:'dot-green', badge:'badge-green', label:'Encerrada'     },
};

function renderOrdens(lista) {
    const div = document.getElementById('listaOrdens');
    if (!lista.length) {
        div.innerHTML = `<div class="empty-state"><i class="bi bi-clipboard-x"></i><p>Nenhuma OS encontrada.</p></div>`;
        return;
    }
    div.innerHTML = lista.map(o => {
        const s = SMOS[o.statusOs] || { dot:'dot-blue', badge:'badge-blue', label: o.statusOs || '—' };
        return `<div class="diag-item">
            <div class="diag-dot ${s.dot}"></div>
            <div class="diag-info">
                <div class="diag-title">OS #${esc(o.id)}
                    <span style="font-size:11px;color:var(--color-muted);font-weight:400;margin-left:6px">Protocolo #${esc(o.idProtocolo)}</span>
                </div>
                <div class="diag-desc">${esc(o.nomeCliente) || '—'} · ${esc(o.tipoProblema) || '—'}</div>
            </div>
            <div class="diag-meta" style="display:flex;flex-direction:column;align-items:flex-end;gap:6px">
                <div class="diag-date">${fmt(o.osInicio)}</div>
                <span class="diag-badge ${s.badge}">${s.label}</span>
                <button class="btn-top" style="font-size:11px;padding:4px 10px" onclick='abrirOS(${JSON.stringify(o)})'>
                    <i class="bi bi-info-circle"></i> Detalhes
                </button>
            </div>
        </div>`;
    }).join('');
}

function filtrarOS(texto) {
    const q = texto.toLowerCase().trim();
    if (!q) {
        renderOrdens(todasOrdens);
        return;
    }
    const filtradas = todasOrdens.filter(o =>
        String(o.id).includes(q) ||
        (o.nomeCliente   || '').toLowerCase().includes(q) ||
        (o.tipoProblema  || '').toLowerCase().includes(q) ||
        String(o.idProtocolo || '').includes(q) ||
        (o.statusOs      || '').toLowerCase().includes(q) ||
        (o.cpfCliente || '').includes(q)
    );
    renderOrdens(filtradas);
}

async function carregarOrdens() {
    const div = document.getElementById('listaOrdens');
    div.innerHTML = `<div class="empty-state"><i class="bi bi-hourglass-split"></i><p>Carregando...</p></div>`;
    try {
        todasOrdens = await listarOrdens();
        document.getElementById('totalOS').textContent = todasOrdens.length;
        renderOrdens(todasOrdens);
    } catch(e) {
        msg('danger', e.message || 'Erro ao carregar OS.');
        div.innerHTML = '';
    }
}

function abrirOS(o) {
    ordemAtual = o;
    t('mosId',    '#' + o.id);
    t('mosP',     '#' + (o.idProtocolo || '—'));
    t('mosSt',    SMOS[o.statusOs]?.label || o.statusOs || '—');
    t('mosPer',   o.periodo === 'manha' ? 'Manhã' : o.periodo === 'tarde' ? 'Tarde' : o.periodo || '—');
    t('mosIni',   fmt(o.osInicio));
    t('mosPrev',  fmt(o.dataPrevista));
    t('mosEncD',  fmt(o.osEncerramento));
    t('mosNome',  o.nomeCliente);
    t('mosTel',   o.telefoneCliente);
    t('mosEnd',   o.enderecoCompleto);
    t('mosEquip', o.modeloEquipamento);
    t('mosProb',  o.tipoProblema);
    t('mosTestes',o.testesFeitoS);

    const encBox = document.getElementById('mosEncerrarBox');
    encBox.style.display = o.statusOs === 'encerrada' ? 'none' : 'block';
    document.getElementById('mosSolucaoEncerrar').value = '';

    am('modalOSDetalhe');
}

async function encerrarOSModal() {
    if (!ordemAtual) return;
    const solucao = document.getElementById('mosSolucaoEncerrar').value.trim();
    if (!solucao) {
        msg('danger', 'Descreva a solução aplicada antes de encerrar a OS.');
        return;
    }
    try {
        await encerrarOS(ordemAtual.id, solucao);
        syncChannel.postMessage({ tipo: 'os-atualizada', dados: { id: ordemAtual.id } });
        msg('success', `OS #${ordemAtual.id} encerrada com sucesso!`);
        fm('modalOSDetalhe');
        carregarOrdens();
    } catch(e) {
        msg('danger', e.message || 'Erro ao encerrar OS.');
    }
}

// ── Modal Nova OS ──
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
        const campo = document.getElementById('novaOSBuscaCliente');
        campo.value = `Protocolo #${protocolo.id} — ${protocolo.nomeCliente || protocolo.cliente?.usuario?.nome || ''}`;
        campo.disabled = true;
        document.getElementById('osProtocolosPendentes').style.display = 'none';
    } else {
        document.getElementById('novaOSBuscaCliente').disabled = false;
    }
    am('modalNovaOS');
}

function filtrarClientesOS(texto) {
    const div = document.getElementById('novaOSBuscaResultados');
    const q = texto.toLowerCase().trim();
    if (!q) { div.style.display = 'none'; return; }

    // First try to find by protocol ID
    const protoPorId = protos.find(p => String(p.id) === q);
    if (protoPorId) {
        div.innerHTML = `
            <div style="padding:8px 12px;cursor:pointer;border-bottom:1px solid var(--color-border);font-size:13px"
                 onmouseover="this.style.background='var(--color-bg)'"
                 onmouseout="this.style.background=''"
                 onclick="selecionarProtocoloDireto(${protoPorId.id})">
                <strong>Protocolo #${esc(protoPorId.id)}</strong><br>
                <span style="font-size:11px;color:var(--color-muted)">${esc(protoPorId.nomeCliente || protoPorId.cliente?.usuario?.nome || '')} · ${esc(protoPorId.tipoProblema || '')}</span>
            </div>`;
        div.style.display = 'block';
        return;
    }

    // Search by client name or CPF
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

async function selecionarClienteOS(id, nome) {
    osClienteSelecionado = clientes.find(c => c.id === id);
    document.getElementById('novaOSBuscaCliente').value = nome;
    document.getElementById('novaOSBuscaResultados').style.display = 'none';

    const sel = document.getElementById('osSelectProtocolo');
    sel.innerHTML = '<option value="">Carregando protocolos...</option>';
    document.getElementById('osProtocolosPendentes').style.display = 'block';

    try {
        // Garante que protos está atualizado
        if (!protos.length) protos = await listarProtocolos();

        const STATUS_PENDENTES = ['aberto', 'em_analise', 'em analise'];
        const protsPendentes = protos.filter(p => {
            const clienteId = p.idCliente || p.cliente?.id;
            return clienteId === id && STATUS_PENDENTES.includes(p.status);
        });

        if (protsPendentes.length) {
            sel.innerHTML = '<option value="">Selecione um protocolo...</option>' +
                protsPendentes.map(p =>
                    `<option value="${p.id}">#${p.id} - ${esc(p.tipoProblema || p.problema?.tipoProblema || 'Sem descrição')}</option>`
                ).join('');
        } else {
            sel.innerHTML = '<option value="">Nenhum protocolo pendente</option>';
        }
    } catch(e) {
        sel.innerHTML = '<option value="">Erro ao carregar protocolos</option>';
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
    t('pvEquip',    p.modeloEquipamento || p.nomeEquipamento || p.equipamento?.modelo || '—');  // <- fix
    t('pvSolucao',  p.tipoSolucao  || p.solucao?.tipoSolucao);
    t('pvObs',      p.observacao);
    document.getElementById('previewProtocolo').style.display = 'block';
}

// ── Controle de vagas ──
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
//  BACKUP / RESTAURAR
// ══════════════════════════════════════════════════════════════════
async function backupDados() {
    try {
        const [clientesBkp, protocolosBkp, ordensBkp] = await Promise.all([
            listarClientes().catch(() => []),
            listarProtocolos().catch(() => []),
            listarOrdens().catch(() => [])
        ]);

        const backup = {
            data: new Date().toISOString(),
            clientes: clientesBkp,
            protocolos: protocolosBkp,
            ordens: ordensBkp
        };

        const blob = new Blob([JSON.stringify(backup, null, 2)], { type: 'application/json' });
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = `helpnet-backup-${new Date().toISOString().slice(0,10)}.json`;
        a.click();
        URL.revokeObjectURL(url);
        msg('success', 'Backup gerado com sucesso!');
    } catch(e) {
        msg('danger', 'Erro ao gerar backup: ' + e.message);
    }
}

function restaurarDados() {
    document.getElementById('inputRestaurar').click();
}

async function processarRestauracao(input) {
    const file = input.files[0];
    if (!file) return;

    try {
        const text = await file.text();
        const dados = JSON.parse(text);
        msg('success', `Arquivo de backup carregado: ${dados.clientes?.length || 0} clientes, ${dados.protocolos?.length || 0} protocolos. Implemente a API de restauração no backend.`);
    } catch(e) {
        msg('danger', 'Erro ao processar arquivo de backup.');
    }
    input.value = '';
}

// ══════════════════════════════════════════════════════════════════
//  UTILITÁRIOS
// ══════════════════════════════════════════════════════════════════
function loadingHTML(icon) {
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

// ── Init ──
carregarProtocolos();
carregarClientes();
carregarOrdens();