package com.ectd.management.repository;

import com.ectd.management.domain.UserGroup;
import org.springframework.data.mongodb.repository.MongoRepository;

public interface UserGroupRepository extends MongoRepository<UserGroup, String> {
    boolean existsByNameIgnoreCase(String name);
}
