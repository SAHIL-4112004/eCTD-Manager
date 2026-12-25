package com.ectd.management.repository;

import com.ectd.management.domain.ProjectAdmin;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.UUID;

public interface ProjectAdminRepository extends JpaRepository<ProjectAdmin, UUID> {
}
