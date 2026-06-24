package com.helpnet.service;

import com.helpnet.model.Agenda;
import com.helpnet.repository.AgendaRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDate;

@Service
public class AgendaService {

    @Autowired
    private AgendaRepository agendaRepository;

    // Busca ou cria o slot para data + período
    private Agenda buscarOuCriar(LocalDate data, Agenda.Periodo periodo) {
        return agendaRepository
                .findByDataVisitaAndPeriodo(data, periodo)
                .orElseGet(() -> {
                    Agenda novo = new Agenda();
                    novo.setDataVisita(data);
                    novo.setPeriodo(periodo);
                    novo.setVagasTotal(4);
                    novo.setVagasUsadas(0);
                    return agendaRepository.save(novo);
                });
    }

    // Consulta vagas disponíveis (usado pelo frontend antes de agendar)
    public Agenda consultar(LocalDate data, Agenda.Periodo periodo) {
        return buscarOuCriar(data, periodo);
    }

    // Consome uma vaga ao gerar OS — lança exceção se não houver vagas
    public void consumirVaga(LocalDate data, Agenda.Periodo periodo) {
        Agenda slot = buscarOuCriar(data, periodo);
        if (slot.getVagasDisponiveis() <= 0) {
            throw new IllegalStateException("Sem vagas disponíveis para este período.");
        }
        slot.setVagasUsadas(slot.getVagasUsadas() + 1);
        agendaRepository.save(slot);
    }

    // Libera uma vaga ao encerrar OS
    public void liberarVaga(LocalDate data, Agenda.Periodo periodo) {
        agendaRepository.findByDataVisitaAndPeriodo(data, periodo).ifPresent(slot -> {
            if (slot.getVagasUsadas() > 0) {
                slot.setVagasUsadas(slot.getVagasUsadas() - 1);
                agendaRepository.save(slot);
            }
        });
    }
}