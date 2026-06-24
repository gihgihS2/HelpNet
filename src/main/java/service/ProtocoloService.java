package com.helpnet.service;

import com.helpnet.dto.ProtocoloRequestDTO;
import com.helpnet.model.Protocolo;
import com.helpnet.model.Solucao;
import com.helpnet.repository.ProtocoloRepository;
import com.helpnet.repository.ClienteRepository;
import com.helpnet.repository.SolucaoRepository;
import com.helpnet.repository.ProblemaRepository;
import com.helpnet.repository.EquipamentoRepository;
import com.helpnet.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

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

    public List<Protocolo> listarTodos() {
        return protocoloRepository.findAll();
    }

    public Optional<Protocolo> buscarPorId(Integer id) {
        return protocoloRepository.findById(id);
    }

    public Protocolo salvar(Protocolo protocolo) {
        return protocoloRepository.save(protocolo);
    }

    public Protocolo salvarFromDTO(ProtocoloRequestDTO dto) {
        Protocolo protocolo = new Protocolo();
        protocolo.setCliente(clienteRepository.findById(dto.getIdCliente()).orElseThrow());
        protocolo.setProblema(problemaRepository.findById(dto.getIdProblema()).orElseThrow());
        protocolo.setEquipamento(equipamentoRepository.findById(dto.getIdEquipamento()).orElseThrow());
        protocolo.setUsuario(usuarioRepository.findById(dto.getIdUsuario()).orElseThrow());
        protocolo.setObservacao(dto.getObservacao());
        protocolo.setStatus(Protocolo.Status.valueOf(dto.getStatus()));
        protocolo.setDataInicio(LocalDateTime.now());

        // Solução: por ID ou por texto livre (busca-ou-cria), ambos opcionais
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

    public Protocolo encerrar(Integer id) {
        Protocolo protocolo = protocoloRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("Protocolo não encontrado."));

        if (protocolo.getSolucao() == null) {
            throw new IllegalArgumentException(
                    "Não é possível encerrar o protocolo sem uma solução definida."
            );
        }

        protocolo.setStatus(Protocolo.Status.fechado);
        protocolo.setDataEncerramento(LocalDateTime.now());
        return protocoloRepository.save(protocolo);
    }

    public void deletar(Integer id) {
        protocoloRepository.deleteById(id);
    }
}