package com.ectd.management.config;

import com.ectd.management.domain.EctdVersion;
import com.ectd.management.domain.RegionalImplementationPackage;
import com.ectd.management.domain.RegulatoryRegion;
import com.ectd.management.repository.EctdVersionRepository;
import com.ectd.management.repository.RegionalImplementationPackageRepository;
import com.ectd.management.repository.RegulatoryRegionRepository;
import org.springframework.boot.CommandLineRunner;
import org.springframework.stereotype.Component;

@Component
public class RegulatoryConfigSeeder implements CommandLineRunner {

    private final RegulatoryRegionRepository regionRepository;
    private final EctdVersionRepository ectdVersionRepository;
    private final RegionalImplementationPackageRepository packageRepository;

    public RegulatoryConfigSeeder(
            RegulatoryRegionRepository regionRepository,
            EctdVersionRepository ectdVersionRepository,
            RegionalImplementationPackageRepository packageRepository) {
        this.regionRepository = regionRepository;
        this.ectdVersionRepository = ectdVersionRepository;
        this.packageRepository = packageRepository;
    }

    @Override
    public void run(String... args) {
        RegulatoryRegion us = regionRepository.findByCode("US_FDA").orElseGet(() -> {
            RegulatoryRegion r = new RegulatoryRegion();
            r.setCode("US_FDA");
            r.setName("United States (FDA)");
            r.setAuthorityName("U.S. Food and Drug Administration");
            r.setReferenceUrl("https://www.fda.gov/drugs/electronic-regulatory-submission-and-review/ectd-submission-standards-ectd-v40-and-regional-m1");
            return regionRepository.save(r);
        });

        RegulatoryRegion jp = regionRepository.findByCode("JP_PMDA").orElseGet(() -> {
            RegulatoryRegion r = new RegulatoryRegion();
            r.setCode("JP_PMDA");
            r.setName("Japan (PMDA / MHLW)");
            r.setAuthorityName("Pharmaceuticals and Medical Devices Agency / MHLW");
            r.setReferenceUrl("https://www.pmda.go.jp/int-activities/int-harmony/ich/0092.html");
            return regionRepository.save(r);
        });

        RegulatoryRegion eu = regionRepository.findByCode("EU_EMA").orElseGet(() -> {
            RegulatoryRegion r = new RegulatoryRegion();
            r.setCode("EU_EMA");
            r.setName("European Union (EMA / NCAs)");
            r.setAuthorityName("European Medicines Agency / National Competent Authorities");
            r.setReferenceUrl("https://www.ema.europa.eu/");
            return regionRepository.save(r);
        });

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

        if (!packageRepository.existsByRegionIdAndPackageVersion(us.getId(), "FDA-M1-v4.0")) {
            RegionalImplementationPackage p = new RegionalImplementationPackage();
            p.setRegionId(us.getId());
            p.setEctdVersionId(v40.getId());
            p.setEctdVersionNumber(v40.getVersionNumber());
            p.setPackageName("FDA Regional Module 1 Implementation Package");
            p.setPackageVersion("FDA-M1-v4.0");
            p.setM1GuideReference("FDA Regional Module 1 Implementation Guide (eCTD v4.0)");
            p.setControlledVocabularyReference("FDA Regional Controlled Vocabulary");
            p.setValidationSpecReference("FDA eCTD v4.0 Validation Specifications & Technical Conformance");
            p.setSupportsV322Transition(true);
            packageRepository.save(p);
        }

        if (!packageRepository.existsByRegionIdAndPackageVersion(jp.getId(), "JP-M1-v4.0")) {
            RegionalImplementationPackage p = new RegionalImplementationPackage();
            p.setRegionId(jp.getId());
            p.setEctdVersionId(v40.getId());
            p.setEctdVersionNumber(v40.getVersionNumber());
            p.setPackageName("PMDA / MHLW Japan Regional Implementation Package");
            p.setPackageVersion("JP-M1-v4.0");
            p.setM1GuideReference("Japan Regional Implementation Guide (PMDA / MHLW)");
            p.setControlledVocabularyReference("Japan Controlled Vocabulary");
            p.setValidationSpecReference("Japan Regional Validation Requirements");
            p.setOidReference("Japan OID Listing");
            p.setSupportsV322Transition(true);
            packageRepository.save(p);
        }

        if (!packageRepository.existsByRegionIdAndPackageVersion(eu.getId(), "EU-M1-v4.0")) {
            RegionalImplementationPackage p = new RegionalImplementationPackage();
            p.setRegionId(eu.getId());
            p.setEctdVersionId(v40.getId());
            p.setEctdVersionNumber(v40.getVersionNumber());
            p.setPackageName("EMA / NCAs EU Regional Module 1 Package");
            p.setPackageVersion("EU-M1-v4.0");
            p.setM1GuideReference("EU Regional Module 1 Implementation Requirements (EMA / NCAs)");
            p.setControlledVocabularyReference("EU Controlled Vocabularies");
            p.setValidationSpecReference("EU Validation Specifications");
            p.setSupportsV322Transition(true);
            packageRepository.save(p);
        }

        if (!packageRepository.existsByRegionIdAndPackageVersion(eu.getId(), "EU-M1-v3.2.2")) {
            RegionalImplementationPackage p = new RegionalImplementationPackage();
            p.setRegionId(eu.getId());
            p.setEctdVersionId(v322.getId());
            p.setEctdVersionNumber(v322.getVersionNumber());
            p.setPackageName("EMA / NCAs EU Module 1 (Transition v3.2.2)");
            p.setPackageVersion("EU-M1-v3.2.2");
            p.setM1GuideReference("EU Module 1 Specification v3.2.2");
            p.setControlledVocabularyReference("EU Controlled Vocabularies (v3.2.2)");
            p.setValidationSpecReference("EU Validation Criteria");
            p.setSupportsV322Transition(true);
            packageRepository.save(p);
        }
    }
}
