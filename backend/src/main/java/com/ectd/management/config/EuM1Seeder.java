package com.ectd.management.config;

import com.ectd.management.domain.EuM1Element;
import com.ectd.management.domain.M1LeavesType;
import com.ectd.management.repository.EuM1ElementRepository;
import com.fasterxml.jackson.core.type.TypeReference;
import com.fasterxml.jackson.databind.ObjectMapper;
import org.springframework.boot.CommandLineRunner;
import org.springframework.core.io.ClassPathResource;
import org.springframework.stereotype.Component;

import java.io.InputStream;
import java.util.List;

@Component
public class EuM1Seeder implements CommandLineRunner {

    private final EuM1ElementRepository elementRepository;
    private final ObjectMapper objectMapper;

    public EuM1Seeder(EuM1ElementRepository elementRepository, ObjectMapper objectMapper) {
        this.elementRepository = elementRepository;
        this.objectMapper = objectMapper;
    }

    public record SeedItem(
            String elementKey,
            String sectionNumber,
            String displayLabel,
            String xmlElementName,
            String parentKey,
            String folderPath,
            String filePattern,
            M1LeavesType leavesType,
            boolean mandatory,
            boolean countryRequired,
            boolean languageRequired,
            boolean pidocRequired,
            String notes,
            int sortOrder
    ) {
    }

    @Override
    public void run(String... args) throws Exception {
        ClassPathResource resource = new ClassPathResource("eu_m1_hierarchy.json");
        try (InputStream is = resource.getInputStream()) {
            List<SeedItem> items = objectMapper.readValue(is, new TypeReference<>() {});
            for (SeedItem item : items) {
                EuM1Element el = elementRepository.findById(item.elementKey()).orElseGet(EuM1Element::new);
                el.setElementKey(item.elementKey());
                el.setSectionNumber(item.sectionNumber());
                el.setDisplayLabel(item.displayLabel());
                el.setXmlElementName(item.xmlElementName());
                el.setParentKey(item.parentKey());
                el.setFolderPath(item.folderPath());
                el.setFilePattern(item.filePattern());
                el.setLeavesType(item.leavesType());
                el.setMandatory(item.mandatory());
                el.setCountryRequired(item.countryRequired());
                el.setLanguageRequired(item.languageRequired());
                el.setPidocRequired(item.pidocRequired());
                el.setNotes(item.notes());
                el.setSortOrder(item.sortOrder());
                el.setAllowedFormats("PDF,XML");
                elementRepository.save(el);
            }
        }
    }
}
