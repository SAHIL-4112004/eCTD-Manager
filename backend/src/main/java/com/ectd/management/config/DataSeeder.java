package com.ectd.management.config;

import com.ectd.management.domain.AccountStatus;
import com.ectd.management.domain.Role;
import com.ectd.management.domain.UserAccount;
import com.ectd.management.repository.RoleRepository;
import com.ectd.management.repository.UserAccountRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;

@Component
public class DataSeeder implements CommandLineRunner {

    private final RoleRepository roleRepository;
    private final UserAccountRepository userRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(
            RoleRepository roleRepository,
            UserAccountRepository userRepository,
            PasswordEncoder passwordEncoder) {
        this.roleRepository = roleRepository;
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    public void run(String... args) {
        Role adminRole = roleRepository.findByName("ADMIN")
                .orElseGet(() -> roleRepository.save(new Role("ADMIN", "System Administrator with full user management")));
        roleRepository.findByName("USER")
                .orElseGet(() -> roleRepository.save(new Role("USER", "Standard Regulatory User")));

        if (!userRepository.existsByEmailIgnoreCase("admin@ectd.local")) {
            UserAccount admin = new UserAccount();
            admin.setFullName("System Administrator");
            admin.setEnrollmentNumber("ADM-001");
            admin.setEmail("admin@ectd.local");
            admin.setContactNumber("+1-000-000-0000");
            admin.setDepartment("Regulatory Affairs");
            admin.setPasswordHash(passwordEncoder.encode("Admin@12345"));
            admin.setStatus(AccountStatus.ACTIVE);
            admin.setMustChangePassword(false);
            admin.setRole(adminRole);
            admin.setCreatedBy("SYSTEM");
            admin.setUpdatedBy("SYSTEM");
            userRepository.save(admin);
        }
    }
}
