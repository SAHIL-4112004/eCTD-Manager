package com.ectd.management.repository;

import com.ectd.management.domain.UserGroupMember;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface UserGroupMemberRepository extends JpaRepository<UserGroupMember, UUID> {
    List<UserGroupMember> findByGroupIdNot(UUID groupId);
    List<UserGroupMember> findByUserId(UUID userId);
    boolean existsByGroupIdAndUserId(UUID groupId, UUID userId);
    void deleteByUserId(UUID userId);
}
