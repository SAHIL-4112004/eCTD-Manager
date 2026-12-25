package com.ectd.management.config;

import com.ectd.management.domain.M1LeavesType;
import com.ectd.management.domain.UsaM1Element;
import com.ectd.management.repository.UsaM1ElementRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.util.List;

@Component
public class UsaM1Seeder implements CommandLineRunner {

    private final UsaM1ElementRepository elementRepository;
    private final ObjectMapper objectMapper;

    public UsaM1Seeder(UsaM1ElementRepository elementRepository, ObjectMapper objectMapper) {
        this.elementRepository = elementRepository;
        this.objectMapper = objectMapper;
    }

    public record SeedItem(
            String ectdElementId,
            String displayLabel,
            String parentElementId,
            M1LeavesType leavesType,
            int sortOrder
    ) {
    }

    @Override
    public void run(String... args) throws Exception {
        if (elementRepository.count() >= 147) {
            return;
        }
        ClassPathResource resource = new ClassPathResource("usa_m1_hierarchy.json");
        try (InputStream is = resource.getInputStream()) {
            List<SeedItem> items = objectMapper.readValue(is, new TypeReference<>() {});
            for (SeedItem item : items) {
                if (!elementRepository.existsById(item.ectdElementId())) {
                    UsaM1Element el = new UsaM1Element();
                    el.setEctdElementId(item.ectdElementId());
                    el.setDisplayLabel(item.displayLabel());
                    el.setParentElementId(item.parentElementId());
                    el.setLeavesType(item.leavesType());
                    el.setSortOrder(item.sortOrder());
                    el.setAllowedFormats("PDF,XML");
                    elementRepository.save(el);
                }
            }
        }
    }
}
