package com.helpnet.dto;

import lombok.Data;

@Data
public class ProtocoloRequestDTO {
    private Integer idCliente;
    private Integer idSolucao;
    private String tipoSolucao; // novo: texto livre, opcional
    private Integer idProblema;
    private Integer idEquipamento;
    private Integer idUsuario;
    private String observacao;
    private String status;
}
