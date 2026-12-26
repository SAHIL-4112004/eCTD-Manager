package com.ectd.management.repository;

import com.ectd.management.domain.FdaMasterOption;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface FdaMasterOptionRepository extends MongoRepository<FdaMasterOption, String> {
    List<FdaMasterOption> findByCategoryAndActiveTrueOrderBySortOrderAsc(String category);
    boolean existsByCategoryAndNameIgnoreCase(String category, String name);
}
