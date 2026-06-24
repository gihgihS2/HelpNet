package com.helpnet.controller;

import com.helpnet.model.Problema;
import com.helpnet.service.ProblemaService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/problemas")
public class ProblemaController {

    @Autowired
    private ProblemaService problemaService;

    @GetMapping
    public List<Problema> listarTodos() {
        return problemaService.listarTodos();
    }

    @GetMapping("/{id}")
    public ResponseEntity<Problema> buscarPorId(@PathVariable Integer id) {
        return problemaService.buscarPorId(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PostMapping
    public Problema salvar(@RequestBody Problema problema) {
        return problemaService.salvar(problema);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Problema> atualizar(@PathVariable Integer id, @RequestBody Problema problema) {
        return problemaService.buscarPorId(id).map(p -> {
            problema.setId(id);
            return ResponseEntity.ok(problemaService.salvar(problema));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Integer id) {
        return problemaService.buscarPorId(id).map(p -> {
            problemaService.deletar(id);
            return ResponseEntity.ok().<Void>build();
        }).orElse(ResponseEntity.notFound().build());
    }
}