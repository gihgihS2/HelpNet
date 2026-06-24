package com.helpnet.controller;

import com.helpnet.model.Agenda;
import com.helpnet.service.AgendaService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.format.annotation.DateTimeFormat;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.Map;

@RestController
@RequestMapping("/api/agenda")
public class AgendaController {

    @Autowired
    private AgendaService agendaService;

    // GET /api/agenda/vagas?data=2025-06-10&periodo=manha
    @GetMapping("/vagas")
    public ResponseEntity<Map<String, Object>> consultarVagas(
            @RequestParam @DateTimeFormat(iso = DateTimeFormat.ISO.DATE) LocalDate data,
            @RequestParam String periodo) {

        Agenda slot = agendaService.consultar(data, Agenda.Periodo.valueOf(periodo));

        return ResponseEntity.ok(Map.of(
                "dataVisita",        slot.getDataVisita().toString(),
                "periodo",           slot.getPeriodo().name(),
                "vagasTotal",        slot.getVagasTotal(),
                "vagasUsadas",       slot.getVagasUsadas(),
                "vagasDisponiveis",  slot.getVagasDisponiveis()
        ));
    }
}