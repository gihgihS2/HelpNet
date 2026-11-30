package com.helpnet.service;

import com.helpnet.dto.OrdemServicoRequestDTO;
import com.helpnet.model.Agenda;
import com.helpnet.model.OrdemServico;
import com.helpnet.model.Protocolo;
import com.helpnet.repository.OrdemServicoRepository;
import com.helpnet.repository.ProtocoloRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.doThrow;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Funcionalidade 3: Ordem de Serviço (criar, encerrar e apagar).
 * Regras: OS exige vaga na agenda; encerrar exige solução e devolve a vaga.
 */
@ExtendWith(MockitoExtension.class)
class OrdemServicoServiceTest {

    private static final LocalDate DATA = LocalDate.of(2026, 12, 10);

    @Mock
    private OrdemServicoRepository ordemServicoRepository;

    @Mock
    private ProtocoloRepository protocoloRepository;

    @Mock
    private AgendaService agendaService;

    @InjectMocks
    private OrdemServicoService ordemServicoService;

    private OrdemServico criarOs(OrdemServico.StatusOs status) {
        OrdemServico os = new OrdemServico();
        os.setId(1);
        os.setProtocolo(new Protocolo());
        os.setStatusOs(status);
        os.setDataPrevista(DATA);
        os.setPeriodo(OrdemServico.Periodo.manha);
        return os;
    }

    // CAMINHO FELIZ: encerra a OS, grava a solução e devolve a vaga da agenda
    @Test
    void encerrar_comSolucao_encerraOsELiberaVaga() {
        OrdemServico os = criarOs(OrdemServico.StatusOs.andamento);
        when(ordemServicoRepository.findById(1)).thenReturn(Optional.of(os));
        when(ordemServicoRepository.save(any(OrdemServico.class))).thenAnswer(i -> i.getArgument(0));

        OrdemServico resultado = ordemServicoService.encerrar(1, "Trocado o cabo");

        assertEquals(OrdemServico.StatusOs.encerrada, resultado.getStatusOs());
        assertTrue(os.getProtocolo().getObservacao().contains("[Solução OS]: Trocado o cabo"));
        verify(agendaService).liberarVaga(DATA, Agenda.Periodo.manha);
    }

    // ERRO: solução em branco (só espaços) não é aceita
    @Test
    void encerrar_comSolucaoEmBranco_lancaExcecao() {
        OrdemServico os = criarOs(OrdemServico.StatusOs.andamento);
        when(ordemServicoRepository.findById(1)).thenReturn(Optional.of(os));

        IllegalArgumentException erro = assertThrows(IllegalArgumentException.class,
                () -> ordemServicoService.encerrar(1, "   "));

        assertEquals("A solução é obrigatória para encerrar a OS.", erro.getMessage());
        verify(agendaService, never()).liberarVaga(any(), any());
    }

    // ERRO: sem vaga na agenda, a OS não pode ser criada nem salva
    @Test
    void salvarFromDTO_semVagaNaAgenda_naoSalvaOs() {
        OrdemServicoRequestDTO dto = new OrdemServicoRequestDTO();
        dto.setIdProtocolo(1);
        dto.setTestesFeitoS("Teste de ping");
        dto.setDataPrevista(DATA);
        dto.setPeriodo("manha");
        dto.setStatusOs("andamento");

        when(protocoloRepository.findById(1)).thenReturn(Optional.of(new Protocolo()));
        doThrow(new IllegalStateException("Sem vagas disponíveis para este período."))
                .when(agendaService).consumirVaga(DATA, Agenda.Periodo.manha);

        assertThrows(IllegalStateException.class, () -> ordemServicoService.salvarFromDTO(dto));

        verify(ordemServicoRepository, never()).save(any());
    }

    // REGRA: apagar OS em andamento devolve a vaga
    @Test
    void deletar_osEmAndamento_liberaVaga() {
        OrdemServico os = criarOs(OrdemServico.StatusOs.andamento);
        when(ordemServicoRepository.findById(1)).thenReturn(Optional.of(os));

        ordemServicoService.deletar(1);

        verify(agendaService).liberarVaga(DATA, Agenda.Periodo.manha);
        verify(ordemServicoRepository).deleteById(1);
    }

    // BORDA: apagar OS já encerrada NÃO devolve vaga de novo (senão contaria duas vezes)
    @Test
    void deletar_osJaEncerrada_naoLiberaVagaDeNovo() {
        OrdemServico os = criarOs(OrdemServico.StatusOs.encerrada);
        when(ordemServicoRepository.findById(1)).thenReturn(Optional.of(os));

        ordemServicoService.deletar(1);

        verify(agendaService, never()).liberarVaga(any(), any());
        verify(ordemServicoRepository).deleteById(1);
    }
}
