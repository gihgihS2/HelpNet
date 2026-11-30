package com.helpnet.service;

import com.helpnet.model.Protocolo;
import com.helpnet.model.Solucao;
import com.helpnet.repository.ProtocoloRepository;
import com.helpnet.repository.SolucaoRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertNotNull;
import static org.junit.jupiter.api.Assertions.assertThrows;
import static org.junit.jupiter.api.Assertions.assertTrue;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.never;
import static org.mockito.Mockito.verify;
import static org.mockito.Mockito.when;

/**
 * Funcionalidade 2: Protocolo (encerrar um atendimento).
 * Regra de negócio: não dá para fechar um protocolo sem solução.
 */
@ExtendWith(MockitoExtension.class)
class ProtocoloServiceTest {

    @Mock
    private ProtocoloRepository protocoloRepository;

    @Mock
    private SolucaoRepository solucaoRepository;

    @InjectMocks
    private ProtocoloService protocoloService;

    private Protocolo criarProtocoloAberto() {
        Protocolo p = new Protocolo();
        p.setId(1);
        p.setStatus(Protocolo.Status.aberto);
        return p;
    }

    // CAMINHO FELIZ: protocolo já tem solução, então fecha normalmente
    @Test
    void encerrar_comSolucaoJaDefinida_fechaProtocolo() {
        Protocolo protocolo = criarProtocoloAberto();
        Solucao solucao = new Solucao();
        solucao.setTipoSolucao("Reinício do roteador");
        protocolo.setSolucao(solucao);

        when(protocoloRepository.findById(1)).thenReturn(Optional.of(protocolo));
        when(protocoloRepository.save(any(Protocolo.class))).thenAnswer(i -> i.getArgument(0));

        Protocolo resultado = protocoloService.encerrar(1, null);

        assertEquals(Protocolo.Status.fechado, resultado.getStatus());
        assertNotNull(resultado.getDataEncerramento());
    }

    // ERRO: sem solução não pode encerrar
    @Test
    void encerrar_semSolucao_lancaExcecao() {
        Protocolo protocolo = criarProtocoloAberto();
        when(protocoloRepository.findById(1)).thenReturn(Optional.of(protocolo));

        IllegalArgumentException erro = assertThrows(IllegalArgumentException.class,
                () -> protocoloService.encerrar(1, null));

        assertTrue(erro.getMessage().contains("sem uma solução"));
        verify(protocoloRepository, never()).save(any());
    }

    // ERRO: protocolo que não existe
    @Test
    void encerrar_protocoloInexistente_lancaExcecao() {
        when(protocoloRepository.findById(99)).thenReturn(Optional.empty());

        IllegalArgumentException erro = assertThrows(IllegalArgumentException.class,
                () -> protocoloService.encerrar(99, "Qualquer solução"));

        assertEquals("Protocolo não encontrado.", erro.getMessage());
    }

    // BORDA: texto da solução com espaços sobrando é limpo e a solução é criada
    @Test
    void encerrar_comTextoNovoComEspacos_criaSolucaoSemEspacos() {
        Protocolo protocolo = criarProtocoloAberto();
        when(protocoloRepository.findById(1)).thenReturn(Optional.of(protocolo));
        when(solucaoRepository.findByTipoSolucao("Troca de cabo")).thenReturn(Optional.empty());
        when(solucaoRepository.save(any(Solucao.class))).thenAnswer(i -> i.getArgument(0));
        when(protocoloRepository.save(any(Protocolo.class))).thenAnswer(i -> i.getArgument(0));

        Protocolo resultado = protocoloService.encerrar(1, "   Troca de cabo   ");

        assertEquals("Troca de cabo", resultado.getSolucao().getTipoSolucao());
        assertEquals(Protocolo.Status.fechado, resultado.getStatus());
    }
}
