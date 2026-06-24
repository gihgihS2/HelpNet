const API_URL = 'http://localhost:8081';

async function handleResponse(response) {
    if (!response.ok) {
        const erro = await response.json().catch(() => ({
            message: response.statusText
        }));
        throw new Error(erro.message ?? `Erro ${response.status}`);
    }

    const text = await response.text();
        if (!text) return null;

        return JSON.parse(text);
    }

async function request(path, options = {}) {
    const response = await fetch(`${API_URL}${path}`, {
        headers: {
            'Content-Type': 'application/json'
        },
        ...options,
    });

    return handleResponse(response);
}

// ── Auth ─────────────────────────────────────────────

async function login(email, senha) {
    const response = await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify({ email, senha }),
    });

    return handleResponse(response);
}

async function cadastrarCliente(dados) {
    const response = await fetch(`${API_URL}/api/auth/cadastrar-cliente`, {
        method: 'POST',
        headers: {
            'Content-Type': 'application/json'
        },
        body: JSON.stringify(dados),
    });

    return handleResponse(response);
}

// ── Protocolos ───────────────────────────────────────

function listarProtocolos() {
    return request('/api/protocolos');
}

function criarProtocolo(dados) {
    return request('/api/protocolos', {
        method: 'POST',
        body: JSON.stringify(dados),
    });
}

function atualizarStatusProtocolo(id, status) {
    return request(`/api/protocolos/${id}/status?status=${status}`, {
        method: 'PUT',
    });
}

function deletarProtocolo(id) {
    return request(`/api/protocolos/${id}`, { method: 'DELETE' });
}

// ── Ordens de Serviço ────────────────────────────────

function criarOrdemServico(dados) {
    return request('/api/ordens', {
        method: 'POST',
        body: JSON.stringify(dados),
    });
}

function listarOrdens() {
    return request('/api/ordens');
}

function encerrarOS(id, solucao) {
    return request(`/api/ordens/${id}/encerrar`, {
        method: 'PUT',
        body: JSON.stringify({ solucao }),
    });
}

// ── Agenda / Vagas ───────────────────────────────────

function consultarVagas(data, periodo) {
    return request(`/api/agenda/vagas?data=${data}&periodo=${periodo}`);
}

// ── Equipamentos ─────────────────────────────────────

function meusEquipamentos(email) {
    return request(`/api/equipamentos/meus/${email}`);
}

function registrarEquipamento(email, dados) {
    return request(`/api/equipamentos/registrar/${email}`, {
        method: 'POST',
        body: JSON.stringify(dados),
    });
}

function listarEquipamentos() {
    return request('/api/equipamentos');
}

function deletarEquipamento(id) {
    return request(`/api/equipamentos/${id}`, { method: 'DELETE' });
}

// ── Problemas e Soluções ─────────────────────────────

function listarProblemas() {
    return request('/api/problemas');
}

function listarSolucoes() {
    return request('/api/solucoes');
}

// ── Clientes ─────────────────────────────────────────

function listarClientes() {
    return request('/api/clientes');
}

// ── Atendentes ──
function cadastrarAtendente(dados) {
    return request('/api/auth/cadastrar-atendente', {
        method: 'POST',
        body: JSON.stringify(dados),
    });
}

function deletarAtendente(id) {
    return request(`/api/auth/atendentes/${id}`, { method: 'DELETE' });
}

function listarAtendentes() {
    return request('/api/auth/atendentes');
}

function atualizarAtendente(id, dados) {
    return request(`/api/auth/atendentes/${id}`, {
        method: 'PUT',
        body: JSON.stringify(dados),
    });
}

// ── Clientes (admin) ──
function atualizarCliente(id, dados) {
    return request(`/api/clientes/${id}`, {
        method: 'PUT',
        body: JSON.stringify(dados),
    });
}

function deletarCliente(id) {
    return request(`/api/clientes/${id}`, { method: 'DELETE' });
}

// ── Ordens (admin) ──
function encerrarOrdemServico(id) {
    return request(`/api/ordens/${id}/encerrar`, { method: 'PUT' });
}
function deletarOS(id) {
    return request(`/api/ordens/${id}`, { method: 'DELETE' });
}

function registrarEquipamentoAdmin(email, dados) {
    return request(`/api/equipamentos/registrar/${email}`, {
        method: 'POST',
        body: JSON.stringify(dados),
    });
}