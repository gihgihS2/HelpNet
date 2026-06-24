package com.helpnet.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import java.time.LocalDate;
import java.time.LocalDateTime;

@Data
@AllArgsConstructor
public class OrdemServicoResponseDTO {
    private Integer id;
    private Integer idProtocolo;       // ← novo
    private String nomeCliente;
    private String telefoneCliente;
    private String enderecoCompleto;
    private String modeloEquipamento;
    private String tipoProblema;
    private String testesFeitoS;
    private LocalDate dataPrevista;
    private String periodo;
    private String statusOs;
    private LocalDateTime osInicio;
    private LocalDateTime osEncerramento; // ← novo
}