-- eCTD Management Software - MySQL Initial Schema (V1)

CREATE TABLE roles (
    id BIGINT NOT NULL AUTO_INCREMENT,
    name VARCHAR(50) NOT NULL,
    description VARCHAR(255),
    PRIMARY KEY (id),
    UNIQUE KEY uk_roles_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE student_batches (
    id BINARY(16) NOT NULL,
    passout_year INT NOT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_student_batches_passout_year (passout_year)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE users (
    id BINARY(16) NOT NULL,
    full_name VARCHAR(150) NOT NULL,
    enrollment_number VARCHAR(80) NOT NULL,
    email VARCHAR(150) NOT NULL,
    contact_number VARCHAR(30) NOT NULL,
    department VARCHAR(120) NOT NULL,
    passout_year INT,
    batch_id BINARY(16),
    password_hash VARCHAR(255) NOT NULL,
    status VARCHAR(20) NOT NULL,
    status_reason VARCHAR(500),
    status_updated_at DATETIME(6),
    status_updated_by VARCHAR(150),
    must_change_password BIT(1) NOT NULL DEFAULT b'1',
    token_version INT NOT NULL DEFAULT 0,
    role_id BIGINT NOT NULL,
    created_by VARCHAR(150),
    updated_by VARCHAR(150),
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    last_login DATETIME(6),
    PRIMARY KEY (id),
    UNIQUE KEY uk_users_enrollment_number (enrollment_number),
    UNIQUE KEY uk_users_email (email),
    KEY idx_users_batch_id (batch_id),
    KEY idx_users_role_id (role_id),
    KEY idx_users_status (status),
    CONSTRAINT fk_users_batch FOREIGN KEY (batch_id) REFERENCES student_batches (id),
    CONSTRAINT fk_users_role FOREIGN KEY (role_id) REFERENCES roles (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE user_groups (
    id BINARY(16) NOT NULL,
    name VARCHAR(120) NOT NULL,
    description VARCHAR(500),
    max_members INT NOT NULL,
    created_by VARCHAR(150),
    updated_by VARCHAR(150),
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_user_groups_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE user_group_members (
    id BINARY(16) NOT NULL,
    group_id BINARY(16) NOT NULL,
    user_id BINARY(16) NOT NULL,
    group_role VARCHAR(20) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_user_group_members_user_id (user_id),
    KEY idx_ugm_group_id (group_id),
    CONSTRAINT fk_ugm_group FOREIGN KEY (group_id) REFERENCES user_groups (id),
    CONSTRAINT fk_ugm_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE status_audit_logs (
    id BINARY(16) NOT NULL,
    action_type VARCHAR(30) NOT NULL,
    performed_by VARCHAR(150) NOT NULL,
    target_user_id BINARY(16),
    target_user_email VARCHAR(150),
    passout_year INT,
    previous_status VARCHAR(20),
    new_status VARCHAR(20) NOT NULL,
    reason VARCHAR(500),
    affected_count INT NOT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_sal_created_at (created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE profile_audit_logs (
    id BINARY(16) NOT NULL,
    user_id BINARY(16) NOT NULL,
    field_name VARCHAR(80) NOT NULL,
    old_value VARCHAR(255),
    new_value VARCHAR(255),
    changed_by VARCHAR(150) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_pal_user_id (user_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE activity_logs (
    id BINARY(16) NOT NULL,
    user_id BINARY(16),
    user_name VARCHAR(150) NOT NULL,
    group_id BINARY(16),
    group_type VARCHAR(20),
    action_type VARCHAR(80) NOT NULL,
    module_section VARCHAR(60) NOT NULL,
    description VARCHAR(500) NOT NULL,
    related_document_id BINARY(16),
    related_submission_id BINARY(16),
    result VARCHAR(20) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_activity_user_created (user_id, created_at),
    KEY idx_activity_group_created (group_id, created_at)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE ectd_submissions (
    id BINARY(16) NOT NULL,
    submission_code VARCHAR(60) NOT NULL,
    submission_name VARCHAR(200) NOT NULL,
    project_name VARCHAR(200) NOT NULL,
    submission_type VARCHAR(80) NOT NULL,
    version VARCHAR(30) NOT NULL,
    status VARCHAR(20) NOT NULL,
    module1completed BIT(1) NOT NULL DEFAULT b'0',
    module2completed BIT(1) NOT NULL DEFAULT b'0',
    module3completed BIT(1) NOT NULL DEFAULT b'0',
    module4completed BIT(1) NOT NULL DEFAULT b'0',
    module5completed BIT(1) NOT NULL DEFAULT b'0',
    created_by_user_id BINARY(16) NOT NULL,
    group_id BINARY(16),
    group_type VARCHAR(20),
    group_name VARCHAR(120),
    finalized_at DATETIME(6),
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_ectd_submissions_code (submission_code),
    KEY idx_sub_created_by (created_by_user_id),
    KEY idx_sub_group_id (group_id),
    CONSTRAINT fk_sub_created_by FOREIGN KEY (created_by_user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE submission_documents (
    id BINARY(16) NOT NULL,
    submission_id BINARY(16) NOT NULL,
    module_number INT NOT NULL,
    file_name VARCHAR(255) NOT NULL,
    file_type VARCHAR(20) NOT NULL,
    google_drive_file_id VARCHAR(255) NOT NULL,
    google_drive_url VARCHAR(500) NOT NULL,
    uploaded_by_user_id BINARY(16) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_subdoc_submission_id (submission_id),
    CONSTRAINT fk_subdoc_submission FOREIGN KEY (submission_id) REFERENCES ectd_submissions (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE regulatory_regions (
    id BINARY(16) NOT NULL,
    code VARCHAR(30) NOT NULL,
    name VARCHAR(120) NOT NULL,
    authority_name VARCHAR(150) NOT NULL,
    reference_url VARCHAR(500) NOT NULL,
    active BIT(1) NOT NULL DEFAULT b'1',
    PRIMARY KEY (id),
    UNIQUE KEY uk_regulatory_regions_code (code),
    UNIQUE KEY uk_regulatory_regions_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE ectd_versions (
    id BINARY(16) NOT NULL,
    version_number VARCHAR(50) NOT NULL,
    description VARCHAR(300),
    active BIT(1) NOT NULL DEFAULT b'1',
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_ectd_versions_number (version_number)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE regional_implementation_packages (
    id BINARY(16) NOT NULL,
    region_id BINARY(16) NOT NULL,
    ectd_version_id BINARY(16) NOT NULL,
    package_name VARCHAR(150) NOT NULL,
    package_version VARCHAR(60) NOT NULL,
    m1guide_reference VARCHAR(300),
    controlled_vocabulary_reference VARCHAR(300),
    validation_spec_reference VARCHAR(300),
    oid_reference VARCHAR(300),
    supportsv322transition BIT(1) NOT NULL DEFAULT b'0',
    active BIT(1) NOT NULL DEFAULT b'1',
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_rip_region (region_id),
    KEY idx_rip_version (ectd_version_id),
    CONSTRAINT fk_rip_region FOREIGN KEY (region_id) REFERENCES regulatory_regions (id),
    CONSTRAINT fk_rip_version FOREIGN KEY (ectd_version_id) REFERENCES ectd_versions (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE departments (
    id BINARY(16) NOT NULL,
    name VARCHAR(120) NOT NULL,
    code VARCHAR(40) NOT NULL,
    active BIT(1) NOT NULL DEFAULT b'1',
    PRIMARY KEY (id),
    UNIQUE KEY uk_departments_name (name),
    UNIQUE KEY uk_departments_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE clients (
    id BINARY(16) NOT NULL,
    name VARCHAR(150) NOT NULL,
    code VARCHAR(40) NOT NULL,
    active BIT(1) NOT NULL DEFAULT b'1',
    PRIMARY KEY (id),
    UNIQUE KEY uk_clients_name (name),
    UNIQUE KEY uk_clients_code (code)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE project_types (
    id BINARY(16) NOT NULL,
    name VARCHAR(100) NOT NULL,
    active BIT(1) NOT NULL DEFAULT b'1',
    PRIMARY KEY (id),
    UNIQUE KEY uk_project_types_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE publish_types (
    id BINARY(16) NOT NULL,
    name VARCHAR(100) NOT NULL,
    active BIT(1) NOT NULL DEFAULT b'1',
    PRIMARY KEY (id),
    UNIQUE KEY uk_publish_types_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE project_templates (
    id BINARY(16) NOT NULL,
    name VARCHAR(120) NOT NULL,
    ectd_version_number VARCHAR(40) NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    active BIT(1) NOT NULL DEFAULT b'1',
    PRIMARY KEY (id),
    UNIQUE KEY uk_project_templates_name (name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE fda_master_options (
    id BINARY(16) NOT NULL,
    category VARCHAR(40) NOT NULL,
    name VARCHAR(150) NOT NULL,
    sort_order INT NOT NULL DEFAULT 0,
    active BIT(1) NOT NULL DEFAULT b'1',
    PRIMARY KEY (id),
    UNIQUE KEY uk_fda_master_options_cat_name (category, name)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE projects (
    id BINARY(16) NOT NULL,
    project_code VARCHAR(50) NOT NULL,
    project_name VARCHAR(180) NOT NULL,
    region_id BINARY(16) NOT NULL,
    ectd_version_id BINARY(16) NOT NULL,
    regional_package_id BINARY(16) NOT NULL,
    ectd_version_snapshot VARCHAR(60) NOT NULL,
    regional_package_version_snapshot VARCHAR(80) NOT NULL,
    publish_type_id BINARY(16) NOT NULL,
    department_id BINARY(16) NOT NULL,
    client_id BINARY(16) NOT NULL,
    project_type_id BINARY(16) NOT NULL,
    template_name VARCHAR(120) NOT NULL,
    application_center VARCHAR(50),
    application_type VARCHAR(80),
    submission_type VARCHAR(120),
    remarks VARCHAR(1000),
    default_admin_id BINARY(16) NOT NULL,
    copy_user_rights BIT(1) NOT NULL DEFAULT b'0',
    status VARCHAR(30) NOT NULL,
    is_demo BIT(1) NOT NULL DEFAULT b'0',
    created_by_user_id BINARY(16) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    UNIQUE KEY uk_projects_code (project_code),
    UNIQUE KEY uk_projects_client_name (client_id, project_name),
    KEY idx_projects_created_by (created_by_user_id),
    CONSTRAINT fk_projects_region FOREIGN KEY (region_id) REFERENCES regulatory_regions (id),
    CONSTRAINT fk_projects_version FOREIGN KEY (ectd_version_id) REFERENCES ectd_versions (id),
    CONSTRAINT fk_projects_package FOREIGN KEY (regional_package_id) REFERENCES regional_implementation_packages (id),
    CONSTRAINT fk_projects_publish_type FOREIGN KEY (publish_type_id) REFERENCES publish_types (id),
    CONSTRAINT fk_projects_department FOREIGN KEY (department_id) REFERENCES departments (id),
    CONSTRAINT fk_projects_client FOREIGN KEY (client_id) REFERENCES clients (id),
    CONSTRAINT fk_projects_project_type FOREIGN KEY (project_type_id) REFERENCES project_types (id),
    CONSTRAINT fk_projects_default_admin FOREIGN KEY (default_admin_id) REFERENCES users (id),
    CONSTRAINT fk_projects_created_by FOREIGN KEY (created_by_user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE project_admins (
    id BINARY(16) NOT NULL,
    project_id BINARY(16) NOT NULL,
    admin_user_id BINARY(16) NOT NULL,
    assigned_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_pa_project (project_id),
    CONSTRAINT fk_pa_project FOREIGN KEY (project_id) REFERENCES projects (id),
    CONSTRAINT fk_pa_admin FOREIGN KEY (admin_user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE project_permissions (
    id BINARY(16) NOT NULL,
    project_id BINARY(16) NOT NULL,
    user_id BINARY(16) NOT NULL,
    can_view BIT(1) NOT NULL DEFAULT b'1',
    can_edit BIT(1) NOT NULL DEFAULT b'0',
    can_manage_docs BIT(1) NOT NULL DEFAULT b'0',
    can_validate BIT(1) NOT NULL DEFAULT b'0',
    granted_by VARCHAR(150),
    PRIMARY KEY (id),
    KEY idx_pp_project_user (project_id, user_id),
    CONSTRAINT fk_pp_project FOREIGN KEY (project_id) REFERENCES projects (id),
    CONSTRAINT fk_pp_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE project_members (
    id BINARY(16) NOT NULL,
    project_id BINARY(16) NOT NULL,
    user_id BINARY(16) NOT NULL,
    member_role VARCHAR(40) NOT NULL,
    added_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_pm_project_user (project_id, user_id),
    CONSTRAINT fk_pm_project FOREIGN KEY (project_id) REFERENCES projects (id),
    CONSTRAINT fk_pm_user FOREIGN KEY (user_id) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE project_audit_logs (
    id BINARY(16) NOT NULL,
    project_id BINARY(16),
    action_type VARCHAR(80) NOT NULL,
    description VARCHAR(500) NOT NULL,
    performed_by VARCHAR(150) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_prj_audit_project (project_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE usa_m1_elements (
    ectd_element_id VARCHAR(180) NOT NULL,
    display_label VARCHAR(220) NOT NULL,
    parent_element_id VARCHAR(180),
    leaves_type VARCHAR(20) NOT NULL,
    sort_order INT NOT NULL,
    allowed_formats VARCHAR(120) NOT NULL,
    PRIMARY KEY (ectd_element_id),
    KEY idx_m1_sort_order (sort_order)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE m1_documents (
    document_id BINARY(16) NOT NULL,
    project_id BINARY(16) NOT NULL,
    module_id VARCHAR(30) NOT NULL,
    ectd_element_id VARCHAR(180) NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    stored_filename VARCHAR(255) NOT NULL,
    mime_type VARCHAR(120) NOT NULL,
    file_size BIGINT NOT NULL,
    google_drive_file_id VARCHAR(255) NOT NULL,
    google_drive_folder_id VARCHAR(255) NOT NULL,
    uploaded_by BINARY(16) NOT NULL,
    uploaded_at DATETIME(6) NOT NULL,
    document_version INT NOT NULL,
    is_current_version BIT(1) NOT NULL DEFAULT b'1',
    previous_version_id BINARY(16),
    document_status VARCHAR(30) NOT NULL,
    PRIMARY KEY (document_id),
    KEY idx_m1doc_project_element (project_id, ectd_element_id),
    CONSTRAINT fk_m1doc_project FOREIGN KEY (project_id) REFERENCES projects (id),
    CONSTRAINT fk_m1doc_element FOREIGN KEY (ectd_element_id) REFERENCES usa_m1_elements (ectd_element_id),
    CONSTRAINT fk_m1doc_uploaded_by FOREIGN KEY (uploaded_by) REFERENCES users (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE m1_document_versions (
    id BINARY(16) NOT NULL,
    document_id BINARY(16) NOT NULL,
    project_id BINARY(16) NOT NULL,
    ectd_element_id VARCHAR(180) NOT NULL,
    version_number INT NOT NULL,
    original_filename VARCHAR(255) NOT NULL,
    stored_filename VARCHAR(255) NOT NULL,
    mime_type VARCHAR(120) NOT NULL,
    file_size BIGINT NOT NULL,
    google_drive_file_id VARCHAR(255) NOT NULL,
    uploaded_by_email VARCHAR(150) NOT NULL,
    action VARCHAR(30) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_m1dv_project_element (project_id, ectd_element_id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;

CREATE TABLE m1_form_submissions (
    id BINARY(16) NOT NULL,
    project_id BINARY(16) NOT NULL,
    ectd_element_id VARCHAR(180) NOT NULL,
    form_type VARCHAR(80) NOT NULL,
    form_data_json VARCHAR(2000) NOT NULL,
    status VARCHAR(30) NOT NULL,
    submitted_by_email VARCHAR(150) NOT NULL,
    created_at DATETIME(6) NOT NULL,
    updated_at DATETIME(6) NOT NULL,
    PRIMARY KEY (id),
    KEY idx_m1fs_project (project_id),
    CONSTRAINT fk_m1fs_project FOREIGN KEY (project_id) REFERENCES projects (id)
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_unicode_ci;
