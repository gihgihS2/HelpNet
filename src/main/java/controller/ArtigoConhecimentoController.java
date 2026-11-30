package com.helpnet.controller;

import com.helpnet.model.ArtigoConhecimento;
import com.helpnet.service.ArtigoConhecimentoService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/conhecimento")
public class ArtigoConhecimentoController {

    @Autowired
    private ArtigoConhecimentoService artigoConhecimentoService;

    @GetMapping
    public List<ArtigoConhecimento> listarTodos() {
        return artigoConhecimentoService.listarTodos();
    }

    @GetMapping("/{id}")
    public ResponseEntity<ArtigoConhecimento> buscarPorId(@PathVariable Integer id) {
        return artigoConhecimentoService.buscarPorId(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }


    @PostMapping
    public ArtigoConhecimento salvar(@RequestBody ArtigoConhecimento artigo) {
        return artigoConhecimentoService.salvar(artigo);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deletar(@PathVariable Integer id) {
        return artigoConhecimentoService.buscarPorId(id).map(a -> {
            artigoConhecimentoService.deletar(id);
            return ResponseEntity.ok().<Void>build();
        }).orElse(ResponseEntity.notFound().build());
    }
}