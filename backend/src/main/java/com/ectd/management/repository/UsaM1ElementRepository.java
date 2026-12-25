package com.ectd.management.repository;

import com.ectd.management.domain.UsaM1Element;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface UsaM1ElementRepository extends JpaRepository<UsaM1Element, String> {
    List<UsaM1Element> findAllByOrderBySortOrderAsc();
}
