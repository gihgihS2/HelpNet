package com.helpnet.service;

import com.helpnet.model.ArtigoConhecimento;
import com.helpnet.repository.ArtigoConhecimentoRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class ArtigoConhecimentoService {

    @Autowired
    private ArtigoConhecimentoRepository artigoConhecimentoRepository;

    public List<ArtigoConhecimento> listarTodos() {
        return artigoConhecimentoRepository.findAll();
    }

    public Optional<ArtigoConhecimento> buscarPorId(Integer id) {
        return artigoConhecimentoRepository.findById(id);
    }


    public ArtigoConhecimento salvar(ArtigoConhecimento artigo) {
        return artigoConhecimentoRepository.save(artigo);
    }

    public void deletar(Integer id) {
        artigoConhecimentoRepository.deleteById(id);
    }
}