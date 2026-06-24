package com.helpnet.service;

import com.helpnet.model.Cliente;
import com.helpnet.model.Usuario;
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
        Cliente cliente = clienteRepository.findById(id)
                .orElseThrow(() -> new RuntimeException("Cliente não encontrado"));

        Integer idUsuario = cliente.getUsuario().getId();

        clienteRepository.deleteById(id);

        usuarioRepository.findById(idUsuario).ifPresent(u -> {
            if (Usuario.NivelAcesso.cliente.equals(u.getNivelAcesso())) {
                usuarioRepository.delete(u);
            }
        });
    }
}