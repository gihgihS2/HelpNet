package com.helpnet.controller;

import com.helpnet.model.Cliente;
import com.helpnet.dto.LoginResponseDTO;
import com.helpnet.model.Usuario;
import com.helpnet.repository.ClienteRepository;
import com.helpnet.repository.EquipamentoRepository;
import com.helpnet.repository.UsuarioRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private UsuarioRepository usuarioRepository;

    @Autowired
    private ClienteRepository clienteRepository;

    @Autowired
    private EquipamentoRepository equipamentoRepository;

    @Autowired
    private PasswordEncoder passwordEncoder;

    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        String email = body.get("email");
        String senha = body.get("senha");

        Usuario usuario = usuarioRepository.findByEmail(email);

        if (usuario == null || !passwordEncoder.matches(senha, usuario.getSenha())) {
            return ResponseEntity.status(401).body("Email ou senha inválidos");
        }

        boolean temEquipamentos = false;
        if (usuario.getNivelAcesso() == Usuario.NivelAcesso.valueOf("cliente")) {
            Cliente cliente = clienteRepository.findByUsuario(usuario);
            if (cliente != null) {
                temEquipamentos = !equipamentoRepository.findByCliente(cliente).isEmpty();
            }
        }

        LoginResponseDTO response = new LoginResponseDTO(
                usuario.getId(),
                usuario.getNome(),
                usuario.getEmail(),
                usuario.getNivelAcesso().name(),
                temEquipamentos,
                "logado"
        );

        return ResponseEntity.ok(response);
    }

    @PostMapping("/cadastrar-atendente")
    public ResponseEntity<?> cadastrarAtendente(@RequestBody Map<String, String> body) {

        if (usuarioRepository.findByEmail(body.get("email")) != null) {
            return ResponseEntity.status(400).body(Map.of("message", "Email já cadastrado!"));
        }

        Usuario usuario = new Usuario();
        usuario.setNome(body.get("nome"));
        usuario.setEmail(body.get("email"));
        usuario.setSenha(passwordEncoder.encode(body.get("senha")));
        usuario.setTelefone(body.get("telefone"));
        usuario.setCpf(body.get("cpf"));
        usuario.setNivelAcesso(Usuario.NivelAcesso.valueOf("atendente"));

        Usuario salvo = usuarioRepository.save(usuario);

        return ResponseEntity.ok(salvo);
    }

    @DeleteMapping("/atendentes/{id}")
    public ResponseEntity<Void> deletarAtendente(@PathVariable Integer id) {
        if (!usuarioRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        usuarioRepository.deleteById(id);
        return ResponseEntity.ok().build();
    }

    @PutMapping("/atendentes/{id}")
    public ResponseEntity<?> atualizarAtendente(@PathVariable Integer id,
                                                @RequestBody Map<String, String> body) {
        return usuarioRepository.findById(id).map(u -> {
            if (body.get("nome")     != null) u.setNome(body.get("nome"));
            if (body.get("email")    != null) u.setEmail(body.get("email"));
            if (body.get("telefone") != null) u.setTelefone(body.get("telefone"));
            if (body.get("cpf")      != null) u.setCpf(body.get("cpf"));
            if (body.get("senha")    != null && !body.get("senha").isBlank())
                u.setSenha(passwordEncoder.encode(body.get("senha")));
            return ResponseEntity.ok(usuarioRepository.save(u));
        }).orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/atendentes")
    public List<Usuario> listarAtendentes() {
        return usuarioRepository.findByNivelAcesso(Usuario.NivelAcesso.atendente);
    }


    @PostMapping("/cadastrar-cliente")
    public ResponseEntity<?> cadastrarCliente(@RequestBody Map<String, String> body) {

        if (usuarioRepository.findByEmail(body.get("email")) != null) {
            return ResponseEntity.status(400).body(Map.of("message", "Email já cadastrado!"));
        }

        Usuario usuario = new Usuario();
        usuario.setNome(body.get("nome"));
        usuario.setEmail(body.get("email"));
        usuario.setSenha(passwordEncoder.encode(body.get("senha")));
        usuario.setTelefone(body.get("telefone"));
        usuario.setCpf(body.get("cpf"));
        usuario.setNivelAcesso(Usuario.NivelAcesso.valueOf("cliente"));

        Usuario usuarioSalvo = usuarioRepository.save(usuario);

        Cliente cliente = new Cliente();
        cliente.setUsuario(usuarioSalvo);
        cliente.setRua(body.get("rua"));
        cliente.setNumero(body.get("numero"));
        cliente.setBairro(body.get("bairro"));
        cliente.setCep(body.get("cep"));
        cliente.setCidade(body.get("cidade"));
        cliente.setEstado(body.get("estado"));
        cliente.setComplemento(body.get("complemento"));

        Cliente salvo = clienteRepository.save(cliente);

        return ResponseEntity.ok(salvo);
    }

}