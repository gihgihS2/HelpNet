package com.helpnet.service;

import com.helpnet.dto.OrdemServicoRequestDTO;
import com.helpnet.model.Agenda;
import com.helpnet.model.OrdemServico;
import com.helpnet.model.Protocolo;
import com.helpnet.model.Solucao;
import com.helpnet.service.AgendaService;
import com.helpnet.repository.OrdemServicoRepository;
import com.helpnet.repository.ProtocoloRepository;
import com.helpnet.repository.SolucaoRepository;
import jakarta.transaction.Transactional;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Optional;

@Service
public class OrdemServicoService {

    @Autowired
    private OrdemServicoRepository ordemServicoRepository;

    @Autowired
    private ProtocoloRepository protocoloRepository;

    @Autowired
    private SolucaoRepository solucaoRepository;

    @Autowired
    private AgendaService agendaService;

    @Transactional
    public List<OrdemServico> listarTodos() {
        return ordemServicoRepository.findAllComDetalhes();
    }

    public Optional<OrdemServico> buscarPorId(Integer id) {
        return ordemServicoRepository.findById(id);
    }

    public OrdemServico salvar(OrdemServico ordemServico) {
        return ordemServicoRepository.save(ordemServico);
    }

    // Cria OS e consome uma vaga do slot
    public OrdemServico salvarFromDTO(OrdemServicoRequestDTO dto) {
        Protocolo protocolo = protocoloRepository.findById(dto.getIdProtocolo()).orElseThrow();

        OrdemServico os = new OrdemServico();
        os.setProtocolo(protocolo);
        os.setTestesFeitos(dto.getTestesFeitoS());
        os.setDataPrevista(dto.getDataPrevista());
        os.setPeriodo(OrdemServico.Periodo.valueOf(dto.getPeriodo()));
        os.setStatusOs(OrdemServico.StatusOs.valueOf(dto.getStatusOs()));
        os.setOsInicio(LocalDateTime.now());

        // Consome vaga — lança exceção se não houver
        agendaService.consumirVaga(
                dto.getDataPrevista(),
                Agenda.Periodo.valueOf(dto.getPeriodo())
        );

        return ordemServicoRepository.save(os);
    }

    // Encerra OS, valida solução e libera vaga
    public OrdemServico encerrar(Integer id, String solucaoTexto) {
        OrdemServico os = ordemServicoRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("OS não encontrada."));

        if (solucaoTexto == null || solucaoTexto.isBlank()) {
            throw new IllegalArgumentException("A solução é obrigatória para encerrar a OS.");
        }

        // Atualiza a solução no protocolo vinculado
        Protocolo protocolo = os.getProtocolo();
        // Busca a solução pelo texto ou cria uma com observação
        // Se sua tabela de soluções for fixa (enum), adapte aqui.
        // Por ora, salva a solução como observação no protocolo.
        protocolo.setObservacao(
                (protocolo.getObservacao() != null ? protocolo.getObservacao() + "\n" : "")
                        + "[Solução OS]: " + solucaoTexto
        );
        protocoloRepository.save(protocolo);

        os.setOsEncerramento(LocalDateTime.now());
        os.setStatusOs(OrdemServico.StatusOs.encerrada);
        OrdemServico salva = ordemServicoRepository.save(os);

        // Libera vaga do slot
        if (os.getDataPrevista() != null && os.getPeriodo() != null) {
            agendaService.liberarVaga(
                    os.getDataPrevista(),
                    Agenda.Periodo.valueOf(os.getPeriodo().name())
            );
        }

        return salva;
    }

    @Transactional
    public void deletar(Integer id) {
        OrdemServico os = ordemServicoRepository.findById(id)
                .orElseThrow(() -> new IllegalArgumentException("OS não encontrada."));

        // Libera vaga se a OS ainda estava em andamento
        if (os.getStatusOs() != OrdemServico.StatusOs.encerrada
                && os.getDataPrevista() != null
                && os.getPeriodo() != null) {
            agendaService.liberarVaga(
                    os.getDataPrevista(),
                    Agenda.Periodo.valueOf(os.getPeriodo().name())
            );
        }

        ordemServicoRepository.deleteById(id);
    }
}