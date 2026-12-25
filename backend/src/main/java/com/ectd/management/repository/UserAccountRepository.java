package com.ectd.management.repository;

import com.ectd.management.domain.UserAccount;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface UserAccountRepository extends JpaRepository<UserAccount, UUID> {
    Optional<UserAccount> findByEmailIgnoreCase(String email);
    Optional<UserAccount> findByEnrollmentNumberIgnoreCase(String enrollmentNumber);
    boolean existsByEmailIgnoreCase(String email);
    boolean existsByEnrollmentNumberIgnoreCase(String enrollmentNumber);
    List<UserAccount> findByBatchIdAndRoleName(UUID batchId, String roleName);
    List<UserAccount> findByRoleNameOrderByFullNameAsc(String roleName);
}
