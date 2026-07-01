package com.helpnet.service;

import com.helpnet.model.Cliente;
import com.helpnet.model.Usuario;
import jakarta.persistence.EntityManager;
import jakarta.persistence.PersistenceContext;
import org.springframework.transaction.annotation.Transactional;
import com.helpnet.repository.ClienteRepository;
import com.helpnet.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
public class ClienteService {

    @Autowired
    private ClienteRepository clienteRepository;

    @Autowired
    private UsuarioRepository usuarioRepository;

    @PersistenceContext
    private EntityManager entityManager;

    public List<Cliente> listarTodos() {
        return clienteRepository.findAll();
    }

    public Optional<Cliente> buscarPorId(Integer id) {
        return clienteRepository.findById(id);
    }

    public Cliente salvar(Cliente cliente) {
        return clienteRepository.save(cliente);
    }

    @Transactional
    public void deletar(Integer id) {
        int count = ((Number) entityManager
                .createNativeQuery("SELECT COUNT(*) FROM clientes WHERE id_clientes = :id")
                .setParameter("id", id)
                .getSingleResult()).intValue();

        if (count == 0) throw new RuntimeException("Cliente não encontrado.");

        Integer idUsuario = ((Number) entityManager
                .createNativeQuery("SELECT id_usuario FROM clientes WHERE id_clientes = :id")
                .setParameter("id", id)
                .getSingleResult()).intValue();

        entityManager.createNativeQuery(
                "DELETE FROM ordem_servico WHERE id_protocolo IN (SELECT id_protocolos FROM protocolos WHERE id_cliente = :id)"
        ).setParameter("id", id).executeUpdate();

        entityManager.createNativeQuery(
                "DELETE FROM protocolos WHERE id_cliente = :id"
        ).setParameter("id", id).executeUpdate();

        entityManager.createNativeQuery(
                "DELETE FROM equipamentos WHERE id_clientes = :id"
        ).setParameter("id", id).executeUpdate();

        entityManager.createNativeQuery(
                "DELETE FROM clientes WHERE id_clientes = :id"
        ).setParameter("id", id).executeUpdate();

        entityManager.createNativeQuery(
                "DELETE FROM usuarios WHERE id_usuarios = :id"
        ).setParameter("id", idUsuario).executeUpdate();
    }
}