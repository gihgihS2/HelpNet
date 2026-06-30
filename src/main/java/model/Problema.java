package com.helpnet.model;

import jakarta.persistence.*;
import lombok.Data;

@Data
@Entity
@Table(name = "problemas")
public class Problema {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_problemas")
    private Integer id;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo_problema", nullable = false)
    private TipoProblema tipoProblema;

    @Column(name = "descrição", columnDefinition = "TEXT")
    private String descricao;

    public enum TipoProblema {
        DESCONEXAO, LENTIDAO, QUEDAS, OUTROS, DUVIDA
    }
}