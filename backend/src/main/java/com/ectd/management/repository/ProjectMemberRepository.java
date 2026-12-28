package com.ectd.management.repository;

import com.ectd.management.domain.ProjectMember;
import org.springframework.data.mongodb.repository.MongoRepository;

import java.util.List;

public interface ProjectMemberRepository extends MongoRepository<ProjectMember, String> {
    List<ProjectMember> findByUserId(String userId);
    boolean existsByProjectIdAndUserId(String projectId, String userId);
    void deleteByProjectId(String projectId);
}
