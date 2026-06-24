package com.helpnet.repository;

import com.helpnet.model.Cliente;
import com.helpnet.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ClienteRepository extends JpaRepository<Cliente, Integer> {
    Cliente findByUsuario(Usuario usuario);
}