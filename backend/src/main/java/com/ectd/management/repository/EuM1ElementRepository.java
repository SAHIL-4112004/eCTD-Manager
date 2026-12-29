package com.ectd.management.repository;

import com.ectd.management.domain.EuM1Element;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface EuM1ElementRepository extends MongoRepository<EuM1Element, String> {
    List<EuM1Element> findAllByOrderBySortOrderAsc();
}
