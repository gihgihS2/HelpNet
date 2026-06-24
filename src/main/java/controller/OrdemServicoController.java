package com.helpnet.controller;

import com.helpnet.dto.OrdemServicoRequestDTO;
import com.helpnet.dto.OrdemServicoResponseDTO;
import com.helpnet.model.Cliente;
import com.helpnet.model.OrdemServico;
import com.helpnet.model.Protocolo;
import com.helpnet.model.Usuario;
import com.helpnet.service.OrdemServicoService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/ordens")
public class OrdemServicoController {

    @Autowired
    private OrdemServicoService ordemServicoService;

    // ── Converte OrdemServico → DTO (evita repetição de código) ──
    private OrdemServicoResponseDTO toDTO(OrdemServico salva) {
        Protocolo protocolo = salva.getProtocolo();
        Cliente   cliente   = protocolo.getCliente();
        Usuario   usuario   = cliente.getUsuario();

        String endereco = cliente.getRua() + ", " + cliente.getNumero()
                + " - " + cliente.getBairro() + ", " + cliente.getCidade()
                + " - " + cliente.getEstado();

        return new OrdemServicoResponseDTO(
                salva.getId(),
                protocolo.getId(),           // ← idProtocolo para o frontend
                usuario.getNome(),
                usuario.getTelefone(),
                endereco,
                protocolo.getEquipamento().getModelo(),
                protocolo.getProblema().getTipoProblema().name(),
                salva.getTestesFeitos(),
                salva.getDataPrevista(),
                salva.getPeriodo() != null ? salva.getPeriodo().name() : null,
                salva.getStatusOs().name(),
                salva.getOsInicio(),
                salva.getOsEncerramento()    // ← encerramento para o frontend
        );
    }

    @GetMapping
    public List<OrdemServicoResponseDTO> listarTodos() {
        return ordemServicoService.listarTodos()
                .stream()
                .map(this::toDTO)
                .collect(Collectors.toList());
    }

    @GetMapping("/{id}")
    public ResponseEntity<OrdemServicoResponseDTO> buscarPorId(@PathVariable Integer id) {
        return ordemServicoService.buscarPorId(id)
                .map(os -> ResponseEntity.ok(toDTO(os)))
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<OrdemServicoResponseDTO> salvar(@RequestBody OrdemServicoRequestDTO dto) {
        OrdemServico salva = ordemServicoService.salvarFromDTO(dto);
        return ResponseEntity.ok(toDTO(salva));
    }

    @PutMapping("/{id}/encerrar")
    public ResponseEntity<OrdemServicoResponseDTO> encerrar(@PathVariable Integer id) {
        return ordemServicoService.buscarPorId(id).map(os -> {
            os.setOsEncerramento(LocalDateTime.now());
            os.setStatusOs(OrdemServico.StatusOs.encerrada);
            return ResponseEntity.ok(toDTO(ordemServicoService.salvar(os)));
        }).orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}")
    public ResponseEntity<OrdemServico> atualizar(
            @PathVariable Integer id,
            @RequestBody OrdemServico ordemServico) {
        return ordemServicoService.buscarPorId(id).map(os -> {
            ordemServico.setId(id);
            return ResponseEntity.ok(ordemServicoService.salvar(ordemServico));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Integer id) {
        return ordemServicoService.buscarPorId(id).map(os -> {
            ordemServicoService.deletar(id);
            return ResponseEntity.ok().<Void>build();
        }).orElse(ResponseEntity.notFound().build());
    }
}