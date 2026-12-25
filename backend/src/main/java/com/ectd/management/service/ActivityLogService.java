package com.ectd.management.service;

import com.ectd.management.domain.ActivityLog;
import com.ectd.management.domain.ActivityResult;
import com.ectd.management.domain.UserAccount;
import com.ectd.management.repository.ActivityLogRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Propagation;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class ActivityLogService {

    private final ActivityLogRepository logRepository;

    public ActivityLogService(ActivityLogRepository logRepository) {
        this.logRepository = logRepository;
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void record(
            UserAccount user,
            String fallbackUserName,
            UUID groupId,
            String groupType,
            String actionType,
            String moduleSection,
            String description,
            UUID relatedDocumentId,
            UUID relatedSubmissionId,
            ActivityResult result) {

        ActivityLog log = new ActivityLog();
        if (user != null) {
            log.setUserId(user.getId());
            log.setUserName(user.getFullName());
            if (groupId == null && user.getBatch() != null) {
                log.setGroupId(user.getBatch().getId());
                log.setGroupType("BATCH");
            } else {
                log.setGroupId(groupId);
                log.setGroupType(groupType);
            }
        } else {
            log.setUserName(fallbackUserName != null && !fallbackUserName.isBlank() ? fallbackUserName : "Unknown");
            log.setGroupId(groupId);
            log.setGroupType(groupType);
        }

        log.setActionType(actionType);
        log.setModuleSection(moduleSection);
        log.setDescription(description);
        log.setRelatedDocumentId(relatedDocumentId);
        log.setRelatedSubmissionId(relatedSubmissionId);
        log.setResult(result);

        logRepository.save(log);
    }

    @Transactional(propagation = Propagation.REQUIRES_NEW)
    public void recordUserAction(
            UserAccount user,
            String actionType,
            String moduleSection,
            String description,
            ActivityResult result) {
        record(user, null, null, null, actionType, moduleSection, description, null, null, result);
    }
}
