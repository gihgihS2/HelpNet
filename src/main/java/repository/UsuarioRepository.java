package com.helpnet.repository;

import com.helpnet.model.Usuario;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface UsuarioRepository extends JpaRepository<Usuario, Integer> {
    Usuario findByEmail(String email);
    Usuario findByCpf(String cpf);
    List<Usuario> findByNivelAcesso(Usuario.NivelAcesso nivelAcesso);
}