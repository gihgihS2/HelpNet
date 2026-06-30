package com.helpnet.controller;

import com.helpnet.model.Cliente;
import com.helpnet.model.Equipamento;
import com.helpnet.model.Usuario;
import com.helpnet.repository.ClienteRepository;
import com.helpnet.repository.EquipamentoRepository;
import com.helpnet.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.List;

@RestController
@RequestMapping("/api/equipamentos")
public class EquipamentoController {

    @Autowired
    private EquipamentoRepository equipamentoRepository;

    @Autowired
    private ClienteRepository clienteRepository;

    @Autowired
    private UsuarioRepository usuarioRepository;

    // Cliente lista seus equipamentos passando o email
    @GetMapping("/meus/{email}")
    public ResponseEntity<?> meusEquipamentos(@PathVariable String email) {

        Usuario usuario = usuarioRepository.findByEmail(email);
        if (usuario == null) {
            return ResponseEntity.status(404).body("Usuário não encontrado!");
        }

        Cliente cliente = clienteRepository.findByUsuario(usuario);
        if (cliente == null) {
            return ResponseEntity.status(404).body("Cliente não encontrado!");
        }

        List<Equipamento> equipamentos = equipamentoRepository.findByCliente(cliente);
        return ResponseEntity.ok(equipamentos);
    }

    // Cliente registra um equipamento passando o email
    @PostMapping("/registrar/{email}")
    public ResponseEntity<?> registrar(
            @PathVariable String email,
            @RequestBody Equipamento body) {

        Usuario usuario = usuarioRepository.findByEmail(email);
        if (usuario == null) {
            return ResponseEntity.status(404).body("Usuário não encontrado!");
        }

        Cliente cliente = clienteRepository.findByUsuario(usuario);
        if (cliente == null) {
            return ResponseEntity.status(404).body("Cliente não encontrado!");
        }

        body.setCliente(cliente);
        body.setDataAlocacao(LocalDate.now());
        body.setStatus(Equipamento.Status.comodato);

        Equipamento salvo = equipamentoRepository.save(body);
        return ResponseEntity.ok(salvo);
    }

    // Admin lista todos os equipamentos
    @GetMapping
    public List<Equipamento> listarTodos() {
        return equipamentoRepository.findAll();
    }

    // Admin busca por id
    @GetMapping("/{id}")
    public ResponseEntity<Equipamento> buscarPorId(@PathVariable Integer id) {
        return equipamentoRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }


    @PutMapping("/{id}")
    public ResponseEntity<Equipamento> atualizar(
            @PathVariable Integer id,
            @RequestBody Equipamento equipamento) {
        return equipamentoRepository.findById(id).map(e -> {
            equipamento.setId(id);
            if (equipamento.getCliente() == null) {
                equipamento.setCliente(e.getCliente());
            }
            equipamento.setDataAlocacao(e.getDataAlocacao());
            if (equipamento.getStatus() == null) equipamento.setStatus(e.getStatus());
            return ResponseEntity.ok(equipamentoRepository.save(equipamento));
        }).orElse(ResponseEntity.notFound().build());
    }

    // Admin apaga
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Integer id) {
        return equipamentoRepository.findById(id).map(e -> {
            equipamentoRepository.deleteById(id);
            return ResponseEntity.ok().<Void>build();
        }).orElse(ResponseEntity.notFound().build());
    }
}