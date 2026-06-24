package com.helpnet.model;

import jakarta.persistence.*;
import lombok.Data;

@Data
@Entity
@Table(name = "solucoes")
public class Solucao {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_solucoes")
    private Integer id;

    @Column(name = "tipo_solucao", nullable = false, length = 50)
    private String tipoSolucao;

    @Column(name = "descricao_solucao", nullable = false, columnDefinition = "TEXT")
    private String descricaoSolucao;
}