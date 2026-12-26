package com.ectd.management.repository;

import com.ectd.management.domain.Client;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ClientRepository extends MongoRepository<Client, String> {
    List<Client> findByActiveTrueOrderByNameAsc();
    boolean existsByNameIgnoreCaseOrCodeIgnoreCase(String name, String code);
}
