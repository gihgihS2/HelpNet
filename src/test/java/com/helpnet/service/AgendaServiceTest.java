package com.helpnet.service;

import com.helpnet.model.Agenda;
import com.helpnet.repository.AgendaRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.LocalDate;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Funcionalidade 1: Agenda (vagas de visita técnica por data e período).
 * O banco de dados é "falso" (mock), então o teste não precisa do MySQL.
 */
@ExtendWith(MockitoExtension.class)
class AgendaServiceTest {

    private static final LocalDate DATA = LocalDate.of(2026, 12, 10);

    @Mock
    private AgendaRepository agendaRepository;

    @InjectMocks
    private AgendaService agendaService;

    private Agenda criarSlot(int vagasUsadas) {
        Agenda slot = new Agenda();
        slot.setDataVisita(DATA);
        slot.setPeriodo(Agenda.Periodo.manha);
        slot.setVagasTotal(4);
        slot.setVagasUsadas(vagasUsadas);
        return slot;
    }

    // CAMINHO FELIZ: ainda tem vaga, então consome uma
    @Test
    void consumirVaga_comVagaDisponivel_incrementaVagasUsadas() {
        Agenda slot = criarSlot(1);
        when(agendaRepository.findByDataVisitaAndPeriodo(DATA, Agenda.Periodo.manha))
                .thenReturn(Optional.of(slot));

        agendaService.consumirVaga(DATA, Agenda.Periodo.manha);

        assertEquals(2, slot.getVagasUsadas());
        verify(agendaRepository).save(slot);
    }

    // ERRO / LIMITE: 4 de 4 vagas usadas, não pode agendar mais
    @Test
    void consumirVaga_semVagas_lancaExcecao() {
        Agenda slotCheio = criarSlot(4);
        when(agendaRepository.findByDataVisitaAndPeriodo(DATA, Agenda.Periodo.manha))
                .thenReturn(Optional.of(slotCheio));

        IllegalStateException erro = assertThrows(IllegalStateException.class,
                () -> agendaService.consumirVaga(DATA, Agenda.Periodo.manha));

        assertEquals("Sem vagas disponíveis para este período.", erro.getMessage());
        verify(agendaRepository, never()).save(any());
    }

    // CAMINHO FELIZ: ao encerrar a OS, a vaga é devolvida
    @Test
    void liberarVaga_comVagaUsada_decrementaVagasUsadas() {
        Agenda slot = criarSlot(2);
        when(agendaRepository.findByDataVisitaAndPeriodo(DATA, Agenda.Periodo.manha))
                .thenReturn(Optional.of(slot));

        agendaService.liberarVaga(DATA, Agenda.Periodo.manha);

        assertEquals(1, slot.getVagasUsadas());
        verify(agendaRepository).save(slot);
    }

    // LIMITE: com 0 vagas usadas, não pode ficar negativo
    @Test
    void liberarVaga_comZeroUsadas_naoFicaNegativo() {
        Agenda slot = criarSlot(0);
        when(agendaRepository.findByDataVisitaAndPeriodo(DATA, Agenda.Periodo.manha))
                .thenReturn(Optional.of(slot));

        agendaService.liberarVaga(DATA, Agenda.Periodo.manha);

        assertEquals(0, slot.getVagasUsadas());
        verify(agendaRepository, never()).save(any());
    }
}
