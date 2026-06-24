package com.helpnet.dto;

import lombok.Data;
import java.time.LocalDate;

@Data
public class OrdemServicoRequestDTO {
    private Integer idProtocolo;
    private String testesFeitoS;
    private LocalDate dataPrevista;
    private String periodo;
    private String statusOs;
}