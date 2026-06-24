package com.helpnet.service;

import com.helpnet.model.Solucao;
import com.helpnet.repository.SolucaoRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class SolucaoService {

    @Autowired
    private SolucaoRepository solucaoRepository;

    public List<Solucao> listarTodos() {
        return solucaoRepository.findAll();
    }

    public Optional<Solucao> buscarPorId(Integer id) {
        return solucaoRepository.findById(id);
    }

    public Solucao salvar(Solucao solucao) {
        return solucaoRepository.save(solucao);
    }

    public void deletar(Integer id) {
        solucaoRepository.deleteById(id);
    }
}