package com.ectd.management.config;

import com.ectd.management.domain.JpM1Element;
import com.ectd.management.domain.M1LeavesType;
import com.ectd.management.repository.JpM1ElementRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.util.List;

@Component
public class JpM1Seeder implements CommandLineRunner {

    private final JpM1ElementRepository elementRepository;
    private final ObjectMapper objectMapper;

    public JpM1Seeder(JpM1ElementRepository elementRepository, ObjectMapper objectMapper) {
        this.elementRepository = elementRepository;
        this.objectMapper = objectMapper;
    }

    public record SeedItem(
            String ectdElementId,
            String sectionNumber,
            String displayLabel,
            String parentElementId,
            M1LeavesType leavesType,
            int sortOrder
    ) {
    }

    @Override
    public void run(String... args) throws Exception {
        ClassPathResource resource = new ClassPathResource("jp_m1_hierarchy.json");
        try (InputStream is = resource.getInputStream()) {
            List<SeedItem> items = objectMapper.readValue(is, new TypeReference<>() {});
            for (SeedItem item : items) {
                JpM1Element el = elementRepository.findById(item.ectdElementId()).orElseGet(JpM1Element::new);
                el.setEctdElementId(item.ectdElementId());
                el.setSectionNumber(item.sectionNumber());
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
