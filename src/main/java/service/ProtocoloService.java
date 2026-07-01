package com.helpnet.service;

import com.helpnet.dto.ProtocoloRequestDTO;
import com.helpnet.dto.ProtocoloResponseDTO;
import com.helpnet.model.Protocolo;
import com.helpnet.model.Solucao;
import com.helpnet.repository.ProtocoloRepository;
import com.helpnet.repository.ClienteRepository;
import com.helpnet.repository.SolucaoRepository;
import com.helpnet.repository.ProblemaRepository;
import com.helpnet.repository.EquipamentoRepository;
import com.helpnet.repository.UsuarioRepository;
import jakarta.persistence.PersistenceContext;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import com.helpnet.repository.OrdemServicoRepository;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class ProtocoloService {

    @Autowired private ProtocoloRepository   protocoloRepository;
    @Autowired private ClienteRepository     clienteRepository;
    @Autowired private SolucaoRepository     solucaoRepository;
    @Autowired private ProblemaRepository    problemaRepository;
    @Autowired private EquipamentoRepository equipamentoRepository;
    @Autowired private UsuarioRepository     usuarioRepository;
    @Autowired private OrdemServicoRepository ordemServicoRepository;
    @PersistenceContext private jakarta.persistence.EntityManager entityManager;


    public List<Protocolo> listarTodos() {
        return protocoloRepository.findAll();
    }

    @Transactional(readOnly = true)
    public List<ProtocoloResponseDTO> listarTodosDTO() {
        return protocoloRepository.findAll().stream()
                .map(this::toResponseDTO)
                .toList();
    }

    public Optional<Protocolo> buscarPorId(Integer id) {
        return protocoloRepository.findById(id);
    }

    @Transactional(readOnly = true)
    public Optional<ProtocoloResponseDTO> buscarPorIdDTO(Integer id) {
        return protocoloRepository.findById(id).map(this::toResponseDTO);
    }

    public Protocolo salvar(Protocolo protocolo) {
        return protocoloRepository.save(protocolo);
    }

    public Protocolo salvarFromDTO(ProtocoloRequestDTO dto) {
        Protocolo protocolo = new Protocolo();
        protocolo.setCliente(clienteRepository.findById(dto.getIdCliente()).orElseThrow());
        protocolo.setProblema(problemaRepository.findById(dto.getIdProblema()).orElseThrow());

        if (dto.getIdEquipamento() != null) {
            protocolo.setEquipamento(equipamentoRepository.findById(dto.getIdEquipamento()).orElseThrow());
        }

        protocolo.setUsuario(usuarioRepository.findById(dto.getIdUsuario()).orElseThrow());
        protocolo.setObservacao(dto.getObservacao());
        protocolo.setStatus(Protocolo.Status.valueOf(dto.getStatus()));
        protocolo.setDataInicio(LocalDateTime.now());

        if (dto.getIdSolucao() != null) {
            protocolo.setSolucao(solucaoRepository.findById(dto.getIdSolucao()).orElseThrow());
        } else if (dto.getTipoSolucao() != null && !dto.getTipoSolucao().isBlank()) {
            protocolo.setSolucao(resolverSolucaoPorTexto(dto.getTipoSolucao()));
        }

        return protocoloRepository.save(protocolo);
    }

    // Busca solução existente pelo texto, ou cria uma nova
    private Solucao resolverSolucaoPorTexto(String tipoSolucao) {
        String textoLimpo = tipoSolucao.trim();
        return solucaoRepository.findByTipoSolucao(textoLimpo)
                .orElseGet(() -> {
                    Solucao nova = new Solucao();
                    nova.setTipoSolucao(textoLimpo);
                    nova.setDescricaoSolucao(textoLimpo);
                    return solucaoRepository.save(nova);
                });
    }

    public Protocolo encerrar(Integer id, String tipoSolucao) {
        Protocolo protocolo = protocoloRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Protocolo não encontrado."));

        if (tipoSolucao != null && !tipoSolucao.isBlank()) {
            protocolo.setSolucao(resolverSolucaoPorTexto(tipoSolucao));
        }

        if (protocolo.getSolucao() == null) {
            throw new IllegalArgumentException(
                    "Não é possível encerrar o protocolo sem uma solução definida."
            );
        }

        protocolo.setStatus(Protocolo.Status.fechado);
        protocolo.setDataEncerramento(LocalDateTime.now());
        return protocoloRepository.save(protocolo);
    }

    @Transactional
    public void deletar(Integer id) {
        int count = ((Number) entityManager
                .createNativeQuery("SELECT COUNT(*) FROM protocolos WHERE id_protocolos = :id")
                .setParameter("id", id)
                .getSingleResult()).intValue();

        if (count == 0) throw new IllegalArgumentException("Protocolo não encontrado.");

        entityManager.createNativeQuery(
                "DELETE FROM ordem_servico WHERE id_protocolo = :id"
        ).setParameter("id", id).executeUpdate();

        entityManager.createNativeQuery(
                "DELETE FROM protocolos WHERE id_protocolos = :id"
        ).setParameter("id", id).executeUpdate();
    }

    // Converte entidade Protocolo -> DTO de resposta, evitando lazy loading no front
    private ProtocoloResponseDTO toResponseDTO(Protocolo p) {
        return new ProtocoloResponseDTO(
                p.getId(),
                p.getCliente().getId(),
                p.getCliente().getUsuario().getNome(),
                p.getProblema().getTipoProblema().name(),
                p.getSolucao() != null ? p.getSolucao().getTipoSolucao() : null,
                p.getEquipamento() != null ? p.getEquipamento().getModelo() : null,
                p.getStatus().name(),
                p.getDataInicio(),
                p.getObservacao()
        );
    }
}