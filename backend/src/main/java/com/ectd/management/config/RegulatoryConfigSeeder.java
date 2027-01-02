package com.ectd.management.config;

import com.ectd.management.domain.*;
import com.ectd.management.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

import java.util.List;
import java.util.Set;
import java.util.stream.Collectors;

@Component
public class RegulatoryConfigSeeder implements CommandLineRunner {

    private final RegulatoryRegionRepository regionRepository;
    private final EctdVersionRepository ectdVersionRepository;
    private final RegionalImplementationPackageRepository packageRepository;
    private final ProjectTemplateRepository templateRepository;
    private final PublishTypeRepository publishTypeRepository;
    private final DepartmentRepository departmentRepository;
    private final ClientRepository clientRepository;
    private final ProjectTypeRepository projectTypeRepository;
    private final FdaMasterOptionRepository fdaOptionRepository;

    public RegulatoryConfigSeeder(
            RegulatoryRegionRepository regionRepository,
            EctdVersionRepository ectdVersionRepository,
            RegionalImplementationPackageRepository packageRepository,
            ProjectTemplateRepository templateRepository,
            PublishTypeRepository publishTypeRepository,
            DepartmentRepository departmentRepository,
            ClientRepository clientRepository,
            ProjectTypeRepository projectTypeRepository,
            FdaMasterOptionRepository fdaOptionRepository) {
        this.regionRepository = regionRepository;
        this.ectdVersionRepository = ectdVersionRepository;
        this.packageRepository = packageRepository;
        this.templateRepository = templateRepository;
        this.publishTypeRepository = publishTypeRepository;
        this.departmentRepository = departmentRepository;
        this.clientRepository = clientRepository;
        this.projectTypeRepository = projectTypeRepository;
        this.fdaOptionRepository = fdaOptionRepository;
    }

    @Override
    public void run(String... args) {
        RegulatoryRegion us = upsertRegion("US_FDA", "US (FDA)", "U.S. Food and Drug Administration",
                "https://www.fda.gov/drugs/electronic-regulatory-submission-and-review/ectd-submission-standards-ectd-v40-and-regional-m1");
        RegulatoryRegion eu = upsertRegion("EU_EMA", "EU (EMA)", "European Medicines Agency / National Competent Authorities",
                "https://www.ema.europa.eu/");
        RegulatoryRegion jp = upsertRegion("JP_PMDA", "Japan (PMDA)", "Pharmaceuticals and Medical Devices Agency / MHLW",
                "https://www.pmda.go.jp/int-activities/int-harmony/ich/0092.html");

        EctdVersion v40 = ectdVersionRepository.findByVersionNumber("4.0").orElseGet(() -> {
            EctdVersion v = new EctdVersion();
            v.setVersionNumber("4.0");
            v.setDescription("ICH eCTD v4.0 Common Implementation Package");
            return ectdVersionRepository.save(v);
        });

        EctdVersion v322 = ectdVersionRepository.findByVersionNumber("3.2.2").orElseGet(() -> {
            EctdVersion v = new EctdVersion();
            v.setVersionNumber("3.2.2");
            v.setDescription("ICH eCTD v3.2.2 (Regional Transition Support)");
            return ectdVersionRepository.save(v);
        });

        seedPackageIfMissing(us, v40, "FDA Regional Module 1 Implementation Package", "FDA-M1-v4.0",
                "FDA Regional Module 1 Implementation Guide (eCTD v4.0)", "FDA Regional Controlled Vocabulary",
                "FDA eCTD v4.0 Validation Specifications & Technical Conformance", null);
        seedPackageIfMissing(us, v322, "FDA Regional Module 1 (eCTD v3.2.2 / US-v2.3)", "FDA-M1-v2.3",
                "FDA eCTD v3.2.2 Module 1 Specifications v2.3", "FDA Regional Controlled Vocabulary (v2.3)",
                "FDA eCTD v3.2.2 Validation Specifications", null);
        seedPackageIfMissing(jp, v40, "PMDA / MHLW Japan Regional Implementation Package (IG v1.6.0)", "JP-M1-v4.0",
                "Japan eCTD v4.0 Implementation Guide v1.6.0", "Japan Controlled Vocabulary",
                "Japan Regional Validation Requirements", "Japan OID Listing");
        seedPackageIfMissing(jp, v322, "PMDA / MHLW Japan Regional Module 1 (eCTD v3.2.2)", "JP-M1-v3.2.2",
                "Japan Regional Module 1 Specification (eCTD v3.2.2)", "Japan Controlled Vocabulary (v3.2.2)",
                "Japan Regional Validation Requirements (v3.2.2)", "Japan OID Listing");
        seedPackageIfMissing(eu, v40, "EMA / NCAs EU eCTD v4.0 Implementation Package (IG v1.3)", "EU-M1-v4.0",
                "EU eCTD v4.0 Implementation Guide v1.3", "EU Controlled Vocabularies (v4.0)",
                "EU eCTD v4.0 Validation Specifications", null);
        seedPackageIfMissing(eu, v322, "EMA / NCAs EU Module 1 v3.1.1 (eCTD v3.2.2)", "EU-M1-v3.2.2",
                "EU Module 1 Specification v3.1.1", "EU Controlled Vocabularies (v3.2.2)",
                "EU Validation Criteria v8.2", null);

        // Deactivate legacy EU-v3.1.1 template name so the exact requested EU templates appear cleanly
        templateRepository.findByName("EU-v3.1.1 (eCTD v3.2.2)").ifPresent(old -> {
            old.setActive(false);
            templateRepository.save(old);
        });

        upsertTemplate("US-v2.3 (eCTD v3.2.2)", "3.2.2", "US_FDA", 1);
        upsertTemplate("US-v4.0", "4.0", "US_FDA", 2);
        upsertTemplate("EU-v3.2.2 (eCTD v3.2.2 – EU Module 1 v3.1.1)", "3.2.2", "EU_EMA", 3);
        upsertTemplate("EU-v4.0 (eCTD v4.0 – EU Implementation Guide v1.3)", "4.0", "EU_EMA", 4);
        upsertTemplate("JP-v3.2.2 (eCTD v3.2.2 – Japan Regional Module 1)", "3.2.2", "JP_PMDA", 5);
        upsertTemplate("JP-v4.0 (eCTD v4.0 – Japan Implementation Guide v1.6.0)", "4.0", "JP_PMDA", 6);

        syncPublishTypes(List.of("eCTD", "NeeS"));
        syncDepartments(List.of(
                new String[]{"Regulatory Affairs", "RA"},
                new String[]{"Formulation R&D", "FRD"},
                new String[]{"Quality Assurance", "QA"},
                new String[]{"Quality Control", "QC"},
                new String[]{"Clinical", "CLIN"}
        ));
        syncClients(List.<String[]>of(
                new String[]{"Parul University Unit1", "PUU1"}
        ));
        syncProjectTypes(List.of("eCTD", "Publishing only", "Lifecycle (sequence update)", "Archive"));

        syncFdaOptions("CENTER", List.of("CDER", "CBER"));
        syncFdaOptions("APPLICATION", List.of(
                "IND", "NDA (505(b)(1))", "NDA (505(b)(2))", "ANDA",
                "BLA (351(a))", "BLA (351(k))", "DMF (Type II, III, IV, V)", "BMF (CBER)"
        ));
        syncFdaOptions("SUBMISSION", List.of(
                "Original (sequence 0000)", "Amendment", "Supplement (PAS, CBE-0, CBE-30)",
                "Annual report", "Response to FDA information request"
        ));
    }

    private RegulatoryRegion upsertRegion(String code, String name, String authority, String url) {
        RegulatoryRegion r = regionRepository.findByCode(code).orElseGet(RegulatoryRegion::new);
        r.setCode(code);
        r.setName(name);
        r.setAuthorityName(authority);
        r.setReferenceUrl(url);
        r.setActive(true);
        return regionRepository.save(r);
    }

    private void seedPackageIfMissing(
            RegulatoryRegion region, EctdVersion ver, String pkgName, String pkgVer,
            String m1Guide, String cv, String valSpec, String oid) {
        if (!packageRepository.existsByRegionIdAndPackageVersion(region.getId(), pkgVer)) {
            RegionalImplementationPackage p = new RegionalImplementationPackage();
            p.setRegionId(region.getId());
            p.setEctdVersionId(ver.getId());
            p.setEctdVersionNumber(ver.getVersionNumber());
            p.setPackageName(pkgName);
            p.setPackageVersion(pkgVer);
            p.setM1GuideReference(m1Guide);
            p.setControlledVocabularyReference(cv);
            p.setValidationSpecReference(valSpec);
            p.setOidReference(oid);
            p.setSupportsV322Transition(true);
            packageRepository.save(p);
        }
    }

    private void upsertTemplate(String name, String ectdVersion, String regionCode, int order) {
        ProjectTemplate t = templateRepository.findByName(name).orElseGet(ProjectTemplate::new);
        t.setName(name);
        t.setEctdVersionNumber(ectdVersion);
        t.setRegionCode(regionCode);
        t.setSortOrder(order);
        t.setActive(true);
        templateRepository.save(t);
    }

    private void syncPublishTypes(List<String> allowed) {
        Set<String> allowedSet = Set.copyOf(allowed);
        for (PublishType existing : publishTypeRepository.findAll()) {
            existing.setActive(allowedSet.contains(existing.getName()));
            publishTypeRepository.save(existing);
        }
        for (String name : allowed) {
            if (!publishTypeRepository.existsByNameIgnoreCase(name)) {
                PublishType pt = new PublishType();
                pt.setName(name);
                pt.setActive(true);
                publishTypeRepository.save(pt);
            }
        }
    }

    private void syncDepartments(List<String[]> items) {
        Set<String> names = items.stream().map(a -> a[0]).collect(Collectors.toSet());
        for (Department d : departmentRepository.findAll()) {
            if (!"DEMO_DEPT".equals(d.getCode())) {
                d.setActive(names.contains(d.getName()));
                departmentRepository.save(d);
            }
        }
        for (String[] pair : items) {
            if (!departmentRepository.existsByNameIgnoreCaseOrCodeIgnoreCase(pair[0], pair[1])) {
                Department d = new Department();
                d.setName(pair[0]);
                d.setCode(pair[1]);
                d.setActive(true);
                departmentRepository.save(d);
            }
        }
    }

    private void syncClients(List<String[]> items) {
        Set<String> names = items.stream().map(a -> a[0]).collect(Collectors.toSet());
        for (Client c : clientRepository.findAll()) {
            if (!"DEMO_CLIENT".equals(c.getCode())) {
                c.setActive(names.contains(c.getName()));
                clientRepository.save(c);
            }
        }
        for (String[] pair : items) {
            if (!clientRepository.existsByNameIgnoreCaseOrCodeIgnoreCase(pair[0], pair[1])) {
                Client c = new Client();
                c.setName(pair[0]);
                c.setCode(pair[1]);
                c.setActive(true);
                clientRepository.save(c);
            }
        }
    }

    private void syncProjectTypes(List<String> allowed) {
        Set<String> allowedSet = Set.copyOf(allowed);
        for (ProjectType pt : projectTypeRepository.findAll()) {
            pt.setActive(allowedSet.contains(pt.getName()));
            projectTypeRepository.save(pt);
        }
        for (String name : allowed) {
            if (!projectTypeRepository.existsByNameIgnoreCase(name)) {
                ProjectType pt = new ProjectType();
                pt.setName(name);
                pt.setActive(true);
                projectTypeRepository.save(pt);
            }
        }
    }

    private void syncFdaOptions(String category, List<String> names) {
        for (int i = 0; i < names.size(); i++) {
            String name = names.get(i);
            if (!fdaOptionRepository.existsByCategoryAndNameIgnoreCase(category, name)) {
                FdaMasterOption opt = new FdaMasterOption();
                opt.setCategory(category);
                opt.setName(name);
                opt.setSortOrder(i + 1);
                opt.setActive(true);
                fdaOptionRepository.save(opt);
            }
        }
    }
}
