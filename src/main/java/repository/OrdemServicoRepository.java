package com.helpnet.repository;

import com.helpnet.model.OrdemServico;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.repository.query.Param;

import java.util.List;

@Repository
public interface OrdemServicoRepository extends JpaRepository<OrdemServico, Integer> {
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(value = "DELETE FROM ordem_servico WHERE id_protocolo = :idProtocolo", nativeQuery = true)
    void deleteByProtocoloId(@Param("idProtocolo") Integer idProtocolo);

    @Query("SELECT os FROM OrdemServico os " +
            "JOIN FETCH os.protocolo p " +
            "LEFT JOIN FETCH p.equipamento " +
            "JOIN FETCH p.cliente c " +
            "JOIN FETCH c.usuario " +
            "JOIN FETCH p.problema")
    List<OrdemServico> findAllComDetalhes();
}
