package com.helpnet.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDate;

@Data
@Entity
@Table(name = "agenda")
public class Agenda {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_agenda")
    private Integer id;

    @Column(name = "data_visita", nullable = false)
    private LocalDate dataVisita;

    @Enumerated(EnumType.STRING)
    @Column(name = "periodo", nullable = false)
    private Periodo periodo;

    @Column(name = "vagas_total", nullable = false)
    private Integer vagasTotal = 4;

    @Column(name = "vagas_usadas", nullable = false)
    private Integer vagasUsadas = 0;

    public enum Periodo {
        manha, tarde
    }

    public Integer getVagasDisponiveis() {
        return vagasTotal - vagasUsadas;
    }
}