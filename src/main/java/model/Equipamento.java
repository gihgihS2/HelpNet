package com.helpnet.model;
import com.helpnet.model.Cliente;


import jakarta.persistence.*;
import lombok.Data;
import java.time.LocalDate;

@Data
@Entity
@Table(name = "equipamentos")
public class Equipamento {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    @Column(name = "id_equipamentos")
    private Integer id;

    @ManyToOne
    @JoinColumn(name = "id_clientes", nullable = false)
    private Cliente cliente;

    @Column(name = "numero_serie", nullable = false, unique = true, length = 45)
    private String numeroSerie;

    @Enumerated(EnumType.STRING)
    @Column(name = "tipo", nullable = false)
    private Tipo tipo;

    @Column(name = "marca", nullable = false, length = 45)
    private String marca;

    @Column(name = "modelo", nullable = false, length = 45)
    private String modelo;

    @Enumerated(EnumType.STRING)
    @Column(name = "status", nullable = false)
    private Status status;

    @Column(name = "data_alocação", nullable = false)
    private LocalDate dataAlocacao;

    @Column(name = "data_devolução")
    private LocalDate dataDevolucao;

    public enum Tipo {
        roteador, ONU
    }

    public enum Status {
        comodato, devolvido
    }
}