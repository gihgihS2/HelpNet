package com.helpnet.model;
import com.helpnet.model.Cliente;
import com.helpnet.model.Solucao;
import com.helpnet.model.Usuario;
import com.helpnet.model.Problema;
import com.helpnet.model.Equipamento;

import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@Entity
@Table(name = "protocolos")
public class Protocolo {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_protocolos")
    private Integer id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_solucoes", nullable = true)
    private Solucao solucao;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_problemas", nullable = false)
    private Problema problema;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_equipamento", nullable = false)
    private Equipamento equipamento;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_usuario", nullable = false)
    private Usuario usuario;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "id_cliente", nullable = false)
    private Cliente cliente;

    @Column(name = "data_inicio", nullable = false)
    private LocalDateTime dataInicio;

    @Column(name = "data_encerramento")
    private LocalDateTime dataEncerramento;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private Status status;

    @Column(name = "observaçao", columnDefinition = "TEXT")
    private String observacao;

    public enum Status {
        aberto, em_analise, fechado
    }
}