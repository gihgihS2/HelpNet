package com.helpnet.model;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "base_conhecimento")
public class ArtigoConhecimento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_conhecimento")
    private Integer id;

    @Column(name = "categoria", nullable = false, length = 80)
    private String categoria;

    @Column(name = "titulo", nullable = false, length = 150)
    private String titulo;

    @Column(name = "sintomas", nullable = false, columnDefinition = "TEXT")
    private String sintomas;

    @Column(name = "palavras_chave", nullable = false, length = 255)
    private String palavrasChave;

    @Column(name = "solucao_passos", nullable = false, columnDefinition = "TEXT")
    private String solucaoPassos;

    @Column(name = "resolve_remoto", nullable = false)
    private Boolean resolveRemoto = true;

    @Column(name = "ativo", nullable = false)
    private Boolean ativo = true;

    @Column(name = "criado_em", insertable = false, updatable = false)
    private LocalDateTime criadoEm;
}