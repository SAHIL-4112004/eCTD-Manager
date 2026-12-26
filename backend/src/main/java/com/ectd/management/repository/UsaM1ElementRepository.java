package com.ectd.management.repository;

import com.ectd.management.domain.UsaM1Element;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface UsaM1ElementRepository extends MongoRepository<UsaM1Element, String> {
    List<UsaM1Element> findAllByOrderBySortOrderAsc();
}
