package com.ectd.management.repository;

import com.ectd.management.domain.PublishType;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface PublishTypeRepository extends MongoRepository<PublishType, String> {
    List<PublishType> findByActiveTrueOrderByNameAsc();
    boolean existsByNameIgnoreCase(String name);
}
