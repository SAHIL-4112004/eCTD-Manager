package com.ectd.management.repository;

import com.ectd.management.domain.FdaMasterOption;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface FdaMasterOptionRepository extends JpaRepository<FdaMasterOption, UUID> {
    List<FdaMasterOption> findByCategoryAndActiveTrueOrderBySortOrderAsc(String category);
    boolean existsByCategoryAndNameIgnoreCase(String category, String name);
}
