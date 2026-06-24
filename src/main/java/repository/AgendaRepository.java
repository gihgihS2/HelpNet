package com.helpnet.repository;

import com.helpnet.model.Agenda;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.time.LocalDate;
import java.util.Optional;

@Repository
public interface AgendaRepository extends JpaRepository<Agenda, Long> {

    Optional<Agenda> findByDataVisitaAndPeriodo(LocalDate dataVisita, Agenda.Periodo periodo);
}