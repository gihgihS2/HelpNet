package com.helpnet.model;
import com.helpnet.model.Protocolo;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "ordem_servico")
public class OrdemServico {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_ordem_servico")
    private Integer id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_protocolo", nullable = false)
    private Protocolo protocolo;

    @Column(name = "testes_feitos", nullable = false, columnDefinition = "TEXT")
    private String testesFeitos;

    @Column(name = "data_prevista", nullable = false)
    private LocalDate dataPrevista;

    @Enumerated(EnumType.STRING)
    @Column(name = "periodo")
    private Periodo periodo;

    @Column(name = "OS_inicio", nullable = false)
    private LocalDateTime osInicio;

    @Column(name = "OS_encerramento")
    private LocalDateTime osEncerramento;

    @Enumerated(EnumType.STRING)
    @Column(name = "status_os", nullable = false)
    private StatusOs statusOs;

    public enum Periodo {
        manha, tarde
    }

    public enum StatusOs {
        andamento, em_resolucao, encerrada
    }
}