package com.helpnet.model;
import com.helpnet.model.Protocolo;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "feedback")
public class Feedback {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_feedback")
    private Integer id;

    @ManyToOne
    @JoinColumn(name = "id_protocolos", nullable = false)
    private Protocolo protocolo;

    @Enumerated(EnumType.STRING)
    @Column(name = "nota", nullable = false)
    private Nota nota;

    @Column(name = "comentario", columnDefinition = "TEXT")
    private String comentario;

    @Column(name = "data", nullable = false)
    private LocalDateTime data;

    public enum Nota {
        _1_ruim, _2_razoavel, _3_bom, _4_muito_bom, _5_excelente
    }
}