package com.ectd.management.repository;

import com.ectd.management.domain.UserGroup;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface UserGroupRepository extends JpaRepository<UserGroup, UUID> {
    boolean existsByNameIgnoreCase(String name);
}
