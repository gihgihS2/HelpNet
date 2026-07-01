package com.helpnet.controller;

import com.helpnet.model.Protocolo;
import com.helpnet.dto.ProtocoloResponseDTO;
import com.helpnet.dto.ProtocoloRequestDTO;
import com.helpnet.service.ProtocoloService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/protocolos")
public class ProtocoloController {

    @Autowired
    private ProtocoloService protocoloService;

    @GetMapping
    public List<ProtocoloResponseDTO> listarTodos() {
        return protocoloService.listarTodosDTO();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Protocolo> buscarPorId(@PathVariable Integer id) {
        return protocoloService.buscarPorId(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<ProtocoloResponseDTO> salvar(@RequestBody ProtocoloRequestDTO dto) {
        Protocolo salvo = protocoloService.salvarFromDTO(dto);

        ProtocoloResponseDTO response = new ProtocoloResponseDTO(
                salvo.getId(),
                salvo.getCliente().getId(),
                salvo.getCliente().getUsuario().getNome(),
                salvo.getProblema().getTipoProblema().name(),
                salvo.getSolucao() != null ? salvo.getSolucao().getTipoSolucao() : null,
                salvo.getEquipamento() != null ? salvo.getEquipamento().getModelo() : null,
                salvo.getStatus().name(),
                salvo.getDataInicio(),
                salvo.getObservacao()
        );
        return ResponseEntity.ok(response);
    }

    // Altera status — se for "fechado", usa o encerrar() que valida solução
    @PutMapping("/{id}/status")
    public ResponseEntity<?> atualizarStatus(
            @PathVariable Integer id,
            @RequestParam String status,
            @RequestParam(required = false) String solucao) {
        try {
            if (status.equals("fechado")) {
                Protocolo encerrado = protocoloService.encerrar(id, solucao);
                return ResponseEntity.ok(encerrado);
            }
            return protocoloService.buscarPorId(id).map(p -> {
                p.setStatus(Protocolo.Status.valueOf(status));
                return ResponseEntity.ok(protocoloService.salvar(p));
            }).orElse(ResponseEntity.notFound().build());
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body(Map.of("message", e.getMessage()));
        }
    }

    @PutMapping("/{id}")
    public ResponseEntity<Protocolo> atualizar(
            @PathVariable Integer id,
            @RequestBody Protocolo protocolo) {
        return protocoloService.buscarPorId(id).map(p -> {
            protocolo.setId(id);
            return ResponseEntity.ok(protocoloService.salvar(protocolo));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Integer id) {
        try {
            protocoloService.deletar(id);
            return ResponseEntity.noContent().build();
        } catch (IllegalArgumentException e) {
            return ResponseEntity.notFound().build();
        }
    }

}