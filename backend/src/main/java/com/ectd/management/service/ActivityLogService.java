package com.ectd.management.service;

import com.ectd.management.domain.ActivityLog;
import com.ectd.management.domain.ActivityResult;
import com.ectd.management.domain.UserAccount;
import com.ectd.management.repository.ActivityLogRepository;
import org.springframework.stereotype.Service;

@Service
public class ActivityLogService {

    private final ActivityLogRepository logRepository;

    public ActivityLogService(ActivityLogRepository logRepository) {
        this.logRepository = logRepository;
    }

    public void record(
            UserAccount user,
            String fallbackUserName,
            String groupId,
            String groupType,
            String actionType,
            String moduleSection,
            String description,
            String relatedDocumentId,
            String relatedSubmissionId,
            ActivityResult result) {

        ActivityLog log = new ActivityLog();
        if (user != null) {
            log.setUserId(user.getId());
            log.setUserName(user.getFullName());
            if (groupId == null && user.getBatchId() != null) {
                log.setGroupId(user.getBatchId());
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

    public void recordUserAction(
            UserAccount user,
            String actionType,
            String moduleSection,
            String description,
            ActivityResult result) {
        record(user, null, null, null, actionType, moduleSection, description, null, null, result);
    }

    public void recordDocumentAction(
            UserAccount user,
            String projectId,
            String moduleSection,
            String ectdElementId,
            String documentId,
            String actionType,
            String description,
            String previousStatus,
            String updatedStatus,
            String remark,
            ActivityResult result) {
        ActivityLog log = new ActivityLog();
        if (user != null) {
            log.setUserId(user.getId());
            log.setUserName(user.getFullName());
            if (user.getBatchId() != null) {
                log.setGroupId(user.getBatchId());
                log.setGroupType("BATCH");
            }
        } else {
            log.setUserName("Unknown");
        }
        log.setProjectId(projectId);
        log.setModuleSection(moduleSection);
        log.setEctdElementId(ectdElementId);
        log.setRelatedDocumentId(documentId);
        log.setActionType(actionType);
        log.setDescription(description);
        log.setPreviousStatus(previousStatus);
        log.setUpdatedStatus(updatedStatus);
        log.setRemark(remark);
        log.setResult(result);
        logRepository.save(log);
    }
}
