package com.helpnet.controller;

import com.helpnet.model.Solucao;
import com.helpnet.service.SolucaoService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/solucoes")
public class SolucaoController {

    @Autowired
    private SolucaoService solucaoService;

    @GetMapping
    public List<Solucao> listarTodos() {
        return solucaoService.listarTodos();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Solucao> buscarPorId(@PathVariable Integer id) {
        return solucaoService.buscarPorId(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public Solucao salvar(@RequestBody Solucao solucao) {
        return solucaoService.salvar(solucao);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Solucao> atualizar(@PathVariable Integer id, @RequestBody Solucao solucao) {
        return solucaoService.buscarPorId(id).map(s -> {
            solucao.setId(id);
            return ResponseEntity.ok(solucaoService.salvar(solucao));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Integer id) {
        return solucaoService.buscarPorId(id).map(s -> {
            solucaoService.deletar(id);
            return ResponseEntity.ok().<Void>build();
        }).orElse(ResponseEntity.notFound().build());
    }
}