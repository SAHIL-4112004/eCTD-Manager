package com.ectd.management.repository;

import com.ectd.management.domain.UserGroupMember;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface UserGroupMemberRepository extends MongoRepository<UserGroupMember, String> {
    List<UserGroupMember> findByGroupId(String groupId);
    List<UserGroupMember> findByGroupIdNot(String groupId);
    List<UserGroupMember> findByUserId(String userId);
    boolean existsByGroupIdAndUserId(String groupId, String userId);
    void deleteByGroupId(String groupId);
    void deleteByUserId(String userId);
}
