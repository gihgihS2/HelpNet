// ══════════════════════════════════════════════════════════════════
//  api.js — HelpNet · Camada de comunicação com o backend
// ══════════════════════════════════════════════════════════════════
const API_URL = 'http://localhost:8081';

async function handleResponse(response) {
    if (!response.ok) {
        const erro = await response.json().catch(() => ({ message: response.statusText }));
        throw new Error(erro.message ?? `Erro ${response.status}`);
    }
    const text = await response.text();
    if (!text) return null;
    return JSON.parse(text);
}

async function request(path, options = {}) {
    const response = await fetch(`${API_URL}${path}`, {
        headers: { 'Content-Type': 'application/json' },
        ...options,
    });
    return handleResponse(response);
}

// ── Auth ─────────────────────────────────────────────

async function login(email, senha) {
    return handleResponse(await fetch(`${API_URL}/api/auth/login`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ email, senha }),
    }));
}

async function cadastrarCliente(dados) {
    return handleResponse(await fetch(`${API_URL}/api/auth/cadastrar-cliente`, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(dados),
    }));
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

function atualizarStatusProtocolo(id, status, solucao) {
    const params = new URLSearchParams({ status });
    if (solucao) params.append('solucao', solucao);
    return request(`/api/protocolos/${id}/status?${params.toString()}`, {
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

function deletarOS(id) {
    return request(`/api/ordens/${id}`, { method: 'DELETE' });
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

function atualizarEquipamento(id, dados) {
    return request(`/api/equipamentos/${id}`, {
        method: 'PUT',
        body: JSON.stringify(dados),
    });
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

function atualizarCliente(id, dados) {
    return request(`/api/clientes/${id}`, {
        method: 'PUT',
        body: JSON.stringify(dados),
    });
}

function deletarCliente(id) {
    return request(`/api/clientes/${id}`, { method: 'DELETE' });
}

// ── Atendentes ───────────────────────────────────────

function listarAtendentes() {
    return request('/api/auth/atendentes');
}

function cadastrarAtendente(dados) {
    return request('/api/auth/cadastrar-atendente', {
        method: 'POST',
        body: JSON.stringify(dados),
    });
}

function atualizarAtendente(id, dados) {
    return request(`/api/auth/atendentes/${id}`, {
        method: 'PUT',
        body: JSON.stringify(dados),
    });
}

function deletarAtendente(id) {
    return request(`/api/auth/atendentes/${id}`, { method: 'DELETE' });
}

// ── Backup / Restore ─────────────────────────────────

function gerarBackup() {
    return request('/api/backup/exportar');
}

function restaurarBackup(dados) {
    return request('/api/backup/importar', {
        method: 'POST',
        body: JSON.stringify(dados),
    });
}