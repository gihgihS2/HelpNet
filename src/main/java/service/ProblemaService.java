package com.helpnet.service;

import com.helpnet.model.Problema;
import com.helpnet.repository.ProblemaRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class ProblemaService {

    @Autowired
    private ProblemaRepository problemaRepository;

    public List<Problema> listarTodos() {
        return problemaRepository.findAll();
    }

    public Optional<Problema> buscarPorId(Integer id) {
        return problemaRepository.findById(id);
    }

    public Problema salvar(Problema problema) {
        return problemaRepository.save(problema);
    }

    public void deletar(Integer id) {
        problemaRepository.deleteById(id);
    }
}