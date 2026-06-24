package com.helpnet.repository;

import com.helpnet.model.Solucao;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.Optional;

@Repository
public interface SolucaoRepository extends JpaRepository<Solucao, Integer> {
    Optional<Solucao> findByTipoSolucao(String tipoSolucao);
}