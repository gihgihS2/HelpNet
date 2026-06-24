package com.helpnet.repository;

import com.helpnet.model.Cliente;
import com.helpnet.model.Equipamento;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface EquipamentoRepository extends JpaRepository<Equipamento, Integer> {
    List<Equipamento> findByCliente(Cliente cliente);
}