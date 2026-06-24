package com.helpnet.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class LoginResponseDTO {
    private String nome;
    private String email;
    private String perfil;
    private boolean temEquipamentos;
    private String token; // ← adiciona isso
}