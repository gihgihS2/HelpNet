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

// Escuta notificações de outras abas (admin, outro atendente, etc.)
syncChannel.addEventListener('message', (event) => {
    const msg = event.data;
    if (!msg) return;

    // Recarregar equipamentos quando outra aba cadastra/exclui
    if (msg.tipo === 'equipamento-cadastrado' || msg.tipo === 'equipamento-excluido') {
        // Se estiver vendo detalhes do cliente afetado, recarregar
        if (clienteAtual && msg.dados?.email === clienteAtual.usuario?.email) {
            recarregarEquipamentosCliente();
        }
        // Recarregar lista de clientes para atualizar contadores
        const secCli = document.getElementById('secaoClientes');
        if (secCli && secCli.style.display !== 'none') {
            carregarClientes();
        }
    }

    // Recarregar clientes
    if (msg.tipo === 'cliente-cadastrado' || msg.tipo === 'cliente-atualizado' || msg.tipo === 'cliente-excluido') {
        const secCli = document.getElementById('secaoClientes');
        if (secCli && secCli.style.display !== 'none') {
            carregarClientes();
        }
    }

    // Recarregar protocolos
    if (msg.tipo === 'protocolo-atualizado' || msg.tipo === 'protocolo-criado' || msg.tipo === 'protocolo-excluido') {
        const secProto = document.getElementById('secaoProtocolos');
        if (secProto && secProto.style.display !== 'none') {
            carregarProtocolos();
        }
        // Atualizar início também
        const secInicio = document.getElementById('secaoInicio');
        if (secInicio && secInicio.style.display !== 'none') {
            carregarProtocolos();
        }
    }

    // Recarregar OS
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
        renderEquipamentos(equips);
    } catch(e) {
        console.warn('Erro ao recarregar equipamentos:', e);
    }
}

// ══════════════════════════════════════════════════════════════════
//  HELPERS
// ══════════════════════════════════════════════════════════════════
function t(id, v)  { const e = document.getElementById(id); if (e) e.textContent = v || '—'; }
function v(id)     { return document.getElementById(id)?.value || ''; }
function fmt(d)    { return d ? new Date(d).toLocaleDateString('pt-BR') : '—'; }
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
    }
}

document.querySelectorAll('.hn-modal-backdrop').forEach(m =>
    m.addEventListener('click', e => { if (e.target === m) m.classList.remove('open'); })
);

// ══════════════════════════════════════════════════════════════════
//  NAVEGAÇÃO
// ══════════════════════════════════════════════════════════════════
const SECOES  = ['Inicio','Protocolos','Ordens','Clientes','Historico','Analises'];
const TITULOS = { Inicio:'Início', Protocolos:'Protocolos', Ordens:'Ordens de Serviço', Clientes:'Clientes', Historico:'Histórico', Analises:'Análises' };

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
    if (nome === 'historico')  carregarHistorico();
    if (nome === 'analises')   carregarAnalises();
    return false;
}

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

// ── Modal de Detalhes do Cliente ──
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
        renderEquipamentos(equips);
    } catch(e) {
        document.getElementById('mcQtdEquip').textContent = '0';
        renderEquipamentos([]);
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

function renderEquipamentos(equips) {
    const div = document.getElementById('mcEquipList');
    if (!equips || !equips.length) {
        div.innerHTML = `<div class="empty-state"><i class="bi bi-laptop"></i><p>Nenhum equipamento cadastrado.</p></div>`;
        return;
    }
    // APENAS ROTEADOR E ONU — ícones atualizados
    const ICONS = { roteador:'bi-router', ONU:'bi-router-fill' };
    div.innerHTML = equips.map(eq => `
        <div class="equip-item">
            <i class="bi ${ICONS[eq.tipo] || 'bi-router'} equip-icon"></i>
            <div class="equip-info">
                <div class="en">${esc(eq.modelo || 'Equipamento')}</div>
                <div class="es">${esc(eq.tipo || '')}${eq.marca ? ' · ' + eq.marca : ''}${eq.numeroSerie ? ' · SN: ' + eq.numeroSerie : ''}</div>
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

// ── Cadastrar Equipamento ──
function abrirModalEquip() {
    document.getElementById('equipSucesso').style.display = 'none';
    document.getElementById('equipForm').style.display    = 'block';
    document.getElementById('equipFooter').style.display  = 'flex';
    ['eqModelo','eqSerial','eqMarca'].forEach(id => document.getElementById(id).value = '');
    document.getElementById('eqTipo').value = '';
    am('modalEquip');
}

async function salvarEquipamento() {
    if (!clienteAtual) return;
    const modelo = document.getElementById('eqModelo').value.trim();
    const tipo = document.getElementById('eqTipo').value;
    if (!modelo) { msg('danger', 'Informe o modelo do equipamento.'); return; }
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

        // Recarregar equipamentos do servidor para sincronização
        const equipsAtualizados = await meusEquipamentos(email);
        clienteAtual.equipamentos = equipsAtualizados;
        document.getElementById('mcQtdEquip').textContent = equipsAtualizados.length;
        renderEquipamentos(equipsAtualizados);

        // Recarregar lista de clientes para sincronizar com outras sessões
        await recarregarClienteAtual();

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

async function recarregarClienteAtual() {
    if (!clienteAtual) return;
    try {
        // Recarregar lista completa de clientes do servidor
        const clientesAtualizados = await listarClientes();
        // Atualizar array global
        clientes = clientesAtualizados;
        // Encontrar o cliente atual na lista atualizada
        const clienteAtualizado = clientes.find(c => c.id === clienteAtual.id);
        if (clienteAtualizado) {
            clienteAtual = clienteAtualizado;
        }
    } catch(e) {
        console.warn('Erro ao recarregar clientes:', e);
    }
}

// ── Cadastrar / Editar Cliente ──
function abrirModalNovoCliente() {
    clienteEditando = null;
    ['cliNome','cliEmail','cliSenha','cliTelefone','cliCpf','cliCep','cliEstado','cliCidade','cliBairro','cliRua','cliNumero','cliComplemento']
        .forEach(id => document.getElementById(id).value = '');
    document.getElementById('cliSenha').placeholder = 'Mínimo 6 caracteres';
    document.getElementById('cliSucesso').style.display = 'none';
    document.getElementById('cliForm').style.display    = 'block';
    document.getElementById('cliFooter').style.display    = 'flex';
    document.getElementById('btnSalvarCliente').innerHTML = `<i class="bi bi-check2"></i> Cadastrar`;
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

// ══════════════════════════════════════════════════════════════════
//  PROTOCOLOS
// ══════════════════════════════════════════════════════════════════
let protos = [];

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

function filtrar(status, btn) {
    document.querySelectorAll('.filter-bar .btn-top').forEach(b => b.classList.remove('af'));
    if (btn) btn.classList.add('af');
    renderProtos(status === 'todos' ? protos : protos.filter(p => p.status === status));
}

let protoAtual = null;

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
    t('mpEquip',    p.nomeEquipamento || p.equipamento?.nome);
    t('mpProblema', p.tipoProblema || p.problema?.tipoProblema);
    t('mpSolucao',  p.tipoSolucao  || p.solucao?.tipoSolucao);
    t('mpObs',      p.observacao);
    document.getElementById('mpSelectStatus').value = p.status || 'aberto';
    document.getElementById('mpAcoes').style.display = p.status === 'fechado' ? 'none' : 'block';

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

    if (novoStatus === 'fechado') {
        const solucao = protoAtual.tipoSolucao || protoAtual.solucao?.tipoSolucao;
        if (!solucao) {
            msg('danger', 'Para encerrar o protocolo, a solução precisa estar preenchida.');
            return;
        }
    }

    try {
        await atualizarStatusProtocolo(protoAtual.id, novoStatus);
        syncChannel.postMessage({ tipo: 'protocolo-atualizado', dados: { id: protoAtual.id } });
        msg('success', `Status do Protocolo #${protoAtual.id} atualizado!`);
        fm('modalProtocolo');
        carregarProtocolos();
    } catch(e) {
        msg('danger', e.message || 'Erro ao atualizar status.');
    }

function gerarOSdoP() {
    fm('modalProtocolo');
    abrirModalNovaOS(protoAtual);
}

// ══════════════════════════════════════════════════════════════════
//  ORDENS DE SERVIÇO
// ══════════════════════════════════════════════════════════════════
let todasOrdens  = [];
let ordemAtual   = null;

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
        (o.statusOs      || '').toLowerCase().includes(q)
    );
    renderOrdens(filtradas);
    if (!texto) document.getElementById('buscaOS').value = '';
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
    t('mosEquip', o.nomeEquipamento);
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

// ── Modal Nova OS ──────────────────────────────────────────────────

function abrirModalNovaOS(protocolo) {
    document.getElementById('novaOSSucesso').style.display    = 'none';
    document.getElementById('novaOSForm').style.display       = 'block';
    document.getElementById('novaOSFooter').style.display     = 'flex';
    document.getElementById('novaOSBusca').value              = '';
    document.getElementById('novaOSTestes').value             = '';
    document.getElementById('novaOSPrevista').value           = '';
    document.getElementById('novaOSPeriodo').value            = '';
    document.getElementById('novaOSIdProtocolo').value        = '';
    document.getElementById('previewProtocolo').style.display = 'none';
    document.getElementById('vagasInfo').style.display        = 'none';
    if (protocolo) preencherPreviewOS(protocolo);
    am('modalNovaOS');
}

function preencherPreviewOS(p) {
    document.getElementById('novaOSIdProtocolo').value = p.id;
    document.getElementById('novaOSBusca').value       = p.id;
    t('pvCliente',  p.nomeCliente  || p.cliente?.usuario?.nome);
    t('pvProblema', p.tipoProblema || p.problema?.tipoProblema);
    t('pvEquip',    p.nomeEquipamento || p.equipamento?.nome);
    t('pvSolucao',  p.tipoSolucao  || p.solucao?.tipoSolucao);
    t('pvObs',      p.observacao);
    document.getElementById('previewProtocolo').style.display = 'block';
}

async function buscarProtocoloOS() {
    const id = parseInt(document.getElementById('novaOSBusca').value);
    if (!id) { msg('danger', 'Informe o ID do protocolo.'); return; }
    const local = protos.find(x => x.id === id);
    if (local) { preencherPreviewOS(local); return; }
    try {
        const res = await fetch(`http://localhost:8081/api/protocolos/${id}`, {
            headers: { 'Content-Type':'application/json'}
        });
        if (!res.ok) throw new Error('Protocolo não encontrado.');
        preencherPreviewOS(await res.json());
    } catch(e) { msg('danger', e.message || 'Protocolo não encontrado.'); }
}

// ── Controle de vagas ──────────────────────────────────────────────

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
//  HISTÓRICO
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
        tbody.innerHTML = `<tr><td colspan="6"><div class="empty-state"><p>Nenhuma ocorrência registrada.</p></div></td></tr>`;
    } else {
        tbody.innerHTML = [...protos].reverse().map(p => {
            const s = SMAP[p.status] || { badge:'badge-blue', label: p.status };
            return `<tr>
                <td style="font-weight:600">#${esc(p.id)}</td>
                <td>${esc(p.tipoProblema || p.problema?.tipoProblema || '—')}</td>
                <td>${esc(p.nomeCliente || p.cliente?.usuario?.nome || '—')}</td>
                <td>${esc(p.observacao || '—')}</td>
                <td><span class="diag-badge ${s.badge}">${s.label}</span></td>
                <td>${fmt(p.dataInicio)}</td>
            </tr>`;
        }).join('');
    }

    const porMes = {};
    protos.forEach(p => {
        if (!p.dataInicio) return;
        const mes = new Date(p.dataInicio).toLocaleDateString('pt-BR', { month:'short', year:'2-digit' });
        porMes[mes] = (porMes[mes] || 0) + 1;
    });
    const ctx = document.getElementById('chartHistTempo')?.getContext('2d');
    if (!ctx) return;
    if (histChartTempo) histChartTempo.destroy();
    histChartTempo = new Chart(ctx, {
        type: 'line',
        data: {
            labels: Object.keys(porMes),
            datasets: [{ label:'Protocolos', data: Object.values(porMes), fill:true,
                backgroundColor:'rgba(45,91,227,.1)', borderColor:'#2D5BE3',
                tension:.4, pointRadius:4, pointBackgroundColor:'#2D5BE3' }]
        },
        options: { responsive:true, plugins:{ legend:{ display:false } }, scales:{ y:{ beginAtZero:true, ticks:{ stepSize:1 } } } }
    });
}

function preencherSelectHistCliente() {
    const sel = document.getElementById('histClienteSel');
    sel.innerHTML = '<option value="">Escolha um cliente...</option>';
    clientes.forEach(c => {
        const nome = c.usuario?.nome || 'Cliente #' + c.id;
        sel.innerHTML += `<option value="${c.id}">${esc(nome)}</option>`;
    });
}

function carregarHistIndividual() {
    const idCliente = parseInt(document.getElementById('histClienteSel').value);
    const div = document.getElementById('histIndividualResult');
    if (!idCliente) { div.innerHTML = ''; return; }
    const c   = clientes.find(x => x.id === idCliente);
    const pts = protos.filter(p => (p.idCliente || p.cliente?.id) === idCliente);
    if (!pts.length) {
        div.innerHTML = `<div class="empty-state"><i class="bi bi-inbox"></i><p>Nenhum protocolo para este cliente.</p></div>`;
        return;
    }
    const nome = c?.usuario?.nome || 'Cliente';
    div.innerHTML = `
        <div style="background:var(--color-surface);border:1px solid var(--color-border);border-radius:var(--radius-lg);overflow:hidden;margin-bottom:16px">
            <div style="padding:12px 16px;border-bottom:1px solid var(--color-border);font-weight:600;font-size:13px">
                <i class="bi bi-person-circle" style="color:var(--color-accent);margin-right:6px"></i>${esc(nome)} — ${pts.length} ocorrência(s)
            </div>
            <table class="hist-table">
                <thead><tr><th>#</th><th>Problema</th><th>Status</th><th>Abertura</th><th>Encerramento</th></tr></thead>
                <tbody>${pts.map(p => {
                    const s = SMAP[p.status] || { badge:'badge-blue', label: p.status };
                    return `<tr>
                        <td style="font-weight:600">#${esc(p.id)}</td>
                        <td>${esc(p.tipoProblema || p.problema?.tipoProblema || '—')}</td>
                        <td><span class="diag-badge ${s.badge}">${s.label}</span></td>
                        <td>${fmt(p.dataInicio)}</td>
                        <td>${fmt(p.dataEncerramento)}</td>
                    </tr>`;
                }).join('')}</tbody>
            </table>
        </div>`;
}

// ══════════════════════════════════════════════════════════════════
//  ANÁLISES
// ══════════════════════════════════════════════════════════════════
let chartStatus    = null;
let chartMensal    = null;
let chartProblemas = null;

async function carregarAnalises() {
    if (!protos.length)   { try { protos   = await listarProtocolos(); } catch(e) {} }
    if (!clientes.length) { try { clientes = await listarClientes();   } catch(e) {} }

    const total    = protos.length;
    const fechados = protos.filter(p => p.status === 'fechado').length;
    const abertos  = protos.filter(p => p.status === 'aberto').length;
    t('indTotal',    total);
    t('indFechados', fechados);
    t('indAbertos',  abertos);

    const ctxSt = document.getElementById('chartStatus')?.getContext('2d');
    if (ctxSt) {
        if (chartStatus) chartStatus.destroy();
        chartStatus = new Chart(ctxSt, {
            type: 'doughnut',
            data: {
                labels: ['Abertos','Em análise','Fechados'],
                datasets: [{ data: [abertos, protos.filter(p => p.status === 'em_analise').length, fechados],
                    backgroundColor:['#2D5BE3','#E5A800','#0E9E6E'], borderWidth:0 }]
            },
            options: { responsive:true, cutout:'65%', plugins:{ legend:{ position:'bottom' } } }
        });
    }

    const porMes = {};
    protos.forEach(p => {
        if (!p.dataInicio) return;
        const mes = new Date(p.dataInicio).toLocaleDateString('pt-BR', { month:'short', year:'2-digit' });
        porMes[mes] = (porMes[mes] || 0) + 1;
    });
    const ctxMen = document.getElementById('chartMensal')?.getContext('2d');
    if (ctxMen) {
        if (chartMensal) chartMensal.destroy();
        chartMensal = new Chart(ctxMen, {
            type: 'bar',
            data: { labels: Object.keys(porMes), datasets: [{ label:'Protocolos', data: Object.values(porMes), backgroundColor:'rgba(45,91,227,.7)', borderRadius:6 }] },
            options: { responsive:true, plugins:{ legend:{ display:false } }, scales:{ y:{ beginAtZero:true, ticks:{ stepSize:1 } } } }
        });
    }

    const freq = {};
    protos.forEach(p => {
        const prob = p.tipoProblema || p.problema?.tipoProblema;
        if (prob) freq[prob] = (freq[prob] || 0) + 1;
    });
    const freqArr = Object.entries(freq).sort((a,b) => b[1]-a[1]);
    const top5    = freqArr.slice(0,5);

    const ctxPr = document.getElementById('chartProblemas')?.getContext('2d');
    if (ctxPr) {
        if (chartProblemas) chartProblemas.destroy();
        chartProblemas = new Chart(ctxPr, {
            type: 'bar',
            data: { labels: top5.map(([k]) => k.length > 20 ? k.slice(0,18)+'…' : k), datasets: [{ data: top5.map(([,v]) => v), backgroundColor:['#2D5BE3','#0E9E6E','#E5A800','#7C3AED','#0891B2'], borderRadius:6 }] },
            options: { indexAxis:'y', responsive:true, plugins:{ legend:{ display:false } }, scales:{ x:{ beginAtZero:true, ticks:{ stepSize:1 } } } }
        });
    }

    const tbody = document.getElementById('freqBody');
    if (freqArr.length) {
        const max = freqArr[0][1];
        tbody.innerHTML = freqArr.map(([prob, cnt], i) => `
            <tr>
                <td style="font-weight:700;color:var(--color-muted)">${i+1}</td>
                <td style="font-weight:500">${esc(prob)}</td>
                <td style="font-weight:700">${cnt}</td>
                <td style="min-width:120px"><div class="freq-bar"><div class="freq-bar-fill" style="width:${(cnt/max*100).toFixed(0)}%"></div></div></td>
            </tr>`
        ).join('');
    } else {
        tbody.innerHTML = `<tr><td colspan="4"><div class="empty-state"><p>Sem dados.</p></div></td></tr>`;
    }

    const locMap = {};
    protos.forEach(p => {
        const cli = clientes.find(c => c.id === (p.idCliente || p.cliente?.id));
        const loc = cli?.cidade || p.cidade || 'Não informada';
        locMap[loc] = (locMap[loc] || 0) + 1;
    });
    const locArr = Object.entries(locMap).sort((a,b) => b[1]-a[1]);
    const locMax = locArr[0]?.[1] || 1;
    const locDiv = document.getElementById('locList');
    locDiv.innerHTML = locArr.length
        ? locArr.slice(0,8).map(([loc, cnt]) => `
            <div class="loc-item">
                <span class="loc-name">${esc(loc)}</span>
                <div class="loc-bar-wrap"><div class="loc-bar-fill" style="width:${(cnt/locMax*100).toFixed(0)}%"></div></div>
                <span class="loc-count">${cnt}</span>
            </div>`).join('')
        : `<div class="empty-state"><i class="bi bi-geo-alt"></i><p>Sem dados de localização.</p></div>`;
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

// ── Init ─────────────────────────────────────────────
carregarProtocolos();
carregarClientes();
carregarOrdens();