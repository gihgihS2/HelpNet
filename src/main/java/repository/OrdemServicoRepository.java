package com.helpnet.repository;

import com.helpnet.model.OrdemServico;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;
import org.springframework.data.jpa.repository.Modifying;
import org.springframework.data.repository.query.Param;

@Repository
public interface OrdemServicoRepository extends JpaRepository<OrdemServico, Integer> {
    @Modifying(clearAutomatically = true, flushAutomatically = true)
    @Query(value = "DELETE FROM ordem_servico WHERE id_protocolo = :idProtocolo", nativeQuery = true)
    void deleteByProtocoloId(@Param("idProtocolo") Integer idProtocolo);
}