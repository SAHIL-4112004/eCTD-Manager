package com.ectd.management.repository;

import com.ectd.management.domain.JpM1Element;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface JpM1ElementRepository extends MongoRepository<JpM1Element, String> {
    List<JpM1Element> findAllByOrderBySortOrderAsc();
}
