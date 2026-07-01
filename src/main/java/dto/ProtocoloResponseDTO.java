//resposta ao criar protocolo

package com.helpnet.dto;

import lombok.AllArgsConstructor;
import lombok.Data;
import java.time.LocalDateTime;

@Data
@AllArgsConstructor
public class ProtocoloResponseDTO {
    private Integer id;
    private Integer idCliente;
    private String nomeCliente;
    private String tipoProblema;
    private String tipoSolucao;
    private String modeloEquipamento;
    private String status;
    private LocalDateTime dataInicio;
    private String observacao;
}