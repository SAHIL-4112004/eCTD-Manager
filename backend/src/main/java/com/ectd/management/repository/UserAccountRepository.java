package com.ectd.management.repository;

import com.ectd.management.domain.UserAccount;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;
import java.util.Optional;

public interface UserAccountRepository extends MongoRepository<UserAccount, String> {
    Optional<UserAccount> findByEmailIgnoreCase(String email);
    Optional<UserAccount> findByEnrollmentNumberIgnoreCase(String enrollmentNumber);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByEnrollmentNumberIgnoreCase(String enrollmentNumber);
    List<UserAccount> findByBatchIdAndRoleName(String batchId, String roleName);
    List<UserAccount> findByRoleNameOrderByFullNameAsc(String roleName);
}
