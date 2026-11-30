package com.helpnet.repository;

import com.helpnet.model.ArtigoConhecimento;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ArtigoConhecimentoRepository extends JpaRepository<ArtigoConhecimento, Integer> {
}