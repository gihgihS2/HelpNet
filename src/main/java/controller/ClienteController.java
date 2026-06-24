package com.helpnet.controller;

import com.helpnet.model.Cliente;
import com.helpnet.model.Usuario;
import com.helpnet.service.ClienteService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/clientes")
public class ClienteController {

    @Autowired
    private ClienteService clienteService;

    @GetMapping
    public List<Cliente> listarTodos() {
        return clienteService.listarTodos();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Cliente> buscarPorId(@PathVariable Integer id) {
        return clienteService.buscarPorId(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public Cliente salvar(@RequestBody Cliente cliente) {
        return clienteService.salvar(cliente);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Cliente> atualizar(@PathVariable Integer id,
                                             @RequestBody Cliente clienteAtualizado) {

        return clienteService.buscarPorId(id).map(c -> {

            // atualiza endereço
            c.setRua(clienteAtualizado.getRua());
            c.setNumero(clienteAtualizado.getNumero());
            c.setBairro(clienteAtualizado.getBairro());
            c.setCep(clienteAtualizado.getCep());
            c.setCidade(clienteAtualizado.getCidade());
            c.setEstado(clienteAtualizado.getEstado());
            c.setComplemento(clienteAtualizado.getComplemento());

            // atualiza dados do usuário vinculado
            if (clienteAtualizado.getUsuario() != null) {
                Usuario u = c.getUsuario();
                if (clienteAtualizado.getUsuario().getNome() != null)
                    u.setNome(clienteAtualizado.getUsuario().getNome());
                if (clienteAtualizado.getUsuario().getEmail() != null)
                    u.setEmail(clienteAtualizado.getUsuario().getEmail());
                if (clienteAtualizado.getUsuario().getTelefone() != null)
                    u.setTelefone(clienteAtualizado.getUsuario().getTelefone());
                if (clienteAtualizado.getUsuario().getCpf() != null)
                    u.setCpf(clienteAtualizado.getUsuario().getCpf());
                if (clienteAtualizado.getUsuario().getSenha() != null
                        && !clienteAtualizado.getUsuario().getSenha().isBlank())
                    u.setSenha(clienteAtualizado.getUsuario().getSenha());
            }

            return ResponseEntity.ok(clienteService.salvar(c));

        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Integer id) {
        return clienteService.buscarPorId(id).map(c -> {
            clienteService.deletar(id);
            return ResponseEntity.ok().<Void>build();
        }).orElse(ResponseEntity.notFound().build());
    }
}