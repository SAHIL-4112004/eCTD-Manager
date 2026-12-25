package com.ectd.management.repository;

import com.ectd.management.domain.Client;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ClientRepository extends JpaRepository<Client, UUID> {
    List<Client> findByActiveTrueOrderByNameAsc();
    boolean existsByNameIgnoreCaseOrCodeIgnoreCase(String name, String code);
}
