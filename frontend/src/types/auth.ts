export type AccountStatus = 'ACTIVE' | 'INACTIVE' | 'SUSPENDED';
export type UserRole = 'ADMIN' | 'USER';

export interface UserAccount {
  id: string;
  fullName: string;
  enrollmentNumber: string;
  email: string;
  contactNumber: string;
  department: string;
  passoutYear: number | null;
  batchId: string | null;
  status: AccountStatus;
  statusReason?: string | null;
  statusUpdatedAt?: string | null;
  statusUpdatedBy?: string | null;
  role: UserRole;
  mustChangePassword: boolean;
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface CreateUserPayload {
  fullName: string;
  enrollmentNumber: string;
  email: string;
  contactNumber: string;
  department: string;
  passoutYear: number;
  status: AccountStatus;
}

export interface CreatedUserResult {
  user: UserAccount;
  temporaryPassword: string;
}

export interface StudentBatchSummary {
  batchId: string;
  passoutYear: number;
  totalStudents: number;
  activeStudents: number;
  inactiveStudents: number;
  suspendedStudents: number;
  createdAt: string;
}

export interface BulkStatusResult {
  passoutYear: number;
  newStatus: AccountStatus;
  affectedCount: number;
  message: string;
}

export type GroupMemberRole = 'CREATE' | 'REVIEW';

export interface GroupMemberSummary {
  id: string;
  fullName: string;
  enrollmentNumber: string;
  email: string;
  department: string;
  role: GroupMemberRole;
}

export interface UserGroup {
  id: string;
  name: string;
  description: string;
  maxMembers: number;
  members: GroupMemberSummary[];
  createdBy?: string;
  updatedBy?: string;
  createdAt: string;
  updatedAt: string;
}

export interface GroupMemberInput {
  userId: string;
  role: GroupMemberRole;
}

export interface GroupPayload {
  name: string;
  description: string;
  maxMembers: number;
  members: GroupMemberInput[];
}

export interface MyGroupSummary {
  id: string;
  type: 'BATCH' | 'CUSTOM';
  name: string;
  passoutYear: number | null;
  totalMembers: number;
  myRole: string | null;
}

export interface GroupMemberProfile {
  id: string;
  fullName: string;
  enrollmentNumber: string;
  email: string;
  contactNumber: string;
  department: string;
  passoutYear: number | null;
  groupRole: string | null;
}

export interface SubmissionSummary {
  id: string;
  submissionCode: string;
  submissionName: string;
  projectName: string;
  submissionType: string;
  version: string;
  status: 'DRAFT' | 'IN_PROGRESS' | 'FINALIZED';
  finalizedAt: string;
  createdByUserId: string;
  createdByName: string;
  createdByEnrollment: string;
  groupId: string | null;
  groupName: string | null;
}

export interface SubmissionDocumentDto {
  id: string;
  moduleNumber: number;
  fileName: string;
  fileType: 'PDF' | 'XML';
  googleDriveFileId: string;
  googleDriveUrl: string;
  createdAt: string;
}

export interface SubmissionDetail {
  submission: SubmissionSummary;
  createdByEmail: string;
  createdByDepartment: string;
  module1Completed: boolean;
  module2Completed: boolean;
  module3Completed: boolean;
  module4Completed: boolean;
  module5Completed: boolean;
  documents: SubmissionDocumentDto[];
}

export interface ActivityLogDto {
  id: string;
  userId: string | null;
  userName: string;
  groupId: string | null;
  groupType: string | null;
  actionType: string;
  moduleSection: string;
  description: string;
  relatedDocumentId: string | null;
  relatedSubmissionId: string | null;
  projectId?: string | null;
  ectdElementId?: string | null;
  previousStatus?: string | null;
  updatedStatus?: string | null;
  remark?: string | null;
  result: 'SUCCESS' | 'FAILURE';
  createdAt: string;
}

export interface PagedLogsResponse {
  items: ActivityLogDto[];
  page: number;
  size: number;
  totalElements: number;
  totalPages: number;
}

export interface RegulatoryRegionDto {
  id: string;
  code: string;
  name: string;
  authorityName: string;
  referenceUrl: string;
}

export interface ConfigOptionDto {
  id: string;
  name: string;
  extra: string | null;
  regionCode?: string | null;
}

export interface RegionalPackageDto {
  id: string;
  ectdVersionId: string;
  ectdVersionNumber: string;
  packageName: string;
  packageVersion: string;
  m1GuideReference: string;
  controlledVocabularyReference: string;
  validationSpecReference: string;
  oidReference: string | null;
  supportsV322Transition: boolean;
}

export interface ProjectConfigOptions {
  regions: RegulatoryRegionDto[];
  templates: ConfigOptionDto[];
  publishTypes: ConfigOptionDto[];
  departments: ConfigOptionDto[];
  clients: ConfigOptionDto[];
  projectTypes: ConfigOptionDto[];
  fdaCenters: ConfigOptionDto[];
  fdaApplications: ConfigOptionDto[];
  fdaSubmissions: ConfigOptionDto[];
  admins: ConfigOptionDto[];
}

export interface CreateProjectPayload {
  projectName: string;
  templateId: string;
  publishTypeId: string;
  regionId: string;
  departmentId: string;
  clientId: string;
  projectTypeId: string;
  applicationCenter: string | null;
  applicationType: string | null;
  submissionType: string | null;
  euProcedureType?: string | null;
  euApplicationCategory?: string | null;
  euApplicationType?: string | null;
  euSubmissionType?: string | null;
  euProcedureNumber?: string | null;
  euProductName?: string | null;
  euInn?: string | null;
  euMah?: string | null;
  euRms?: string | null;
  euCms?: string[] | null;
  euRegulatoryActivity?: string | null;
  euRelatedSequence?: string | null;
  euSequenceNumber?: string | null;
  jpApplicationCategory?: string | null;
  jpSubmissionType?: string | null;
  jpReceiptNumber?: string | null;
  jpApplicationNumber?: string | null;
  jpProductName?: string | null;
  jpGenericName?: string | null;
  jpApplicantName?: string | null;
  jpSubmissionClassification?: string | null;
  jpSequenceNumber?: string | null;
  jpPreviousSequence?: string | null;
  jpSubmissionRoute?: string | null;
  jpReviewStatus?: string | null;
  remarks: string;
  defaultAdminId: string;
  copyUserRights: boolean;
}

export interface ProjectSummaryDto {
  id: string;
  projectCode: string;
  projectName: string;
  templateName: string;
  regionCode: string;
  regionName: string;
  ectdVersion: string;
  regionalPackageVersion: string;
  regionalPackageName: string;
  publishType: string;
  department: string;
  client: string;
  projectType: string;
  applicationCenter: string | null;
  applicationType: string | null;
  submissionType: string | null;
  euProcedureType: string | null;
  euApplicationCategory: string | null;
  euApplicationType: string | null;
  euSubmissionType: string | null;
  euProcedureNumber: string | null;
  euProductName: string | null;
  euInn: string | null;
  euMah: string | null;
  euRms: string | null;
  euCms: string[] | null;
  euRegulatoryActivity: string | null;
  euRelatedSequence: string | null;
  euSequenceNumber: string | null;
  jpApplicationCategory: string | null;
  jpSubmissionType: string | null;
  jpReceiptNumber: string | null;
  jpApplicationNumber: string | null;
  jpProductName: string | null;
  jpGenericName: string | null;
  jpApplicantName: string | null;
  jpSubmissionClassification: string | null;
  jpSequenceNumber: string | null;
  jpPreviousSequence: string | null;
  jpSubmissionRoute: string | null;
  jpReviewStatus: string | null;
  createdByName: string;
  defaultAdminName: string;
  status: string;
  isDemo: boolean;
  copyUserRights: boolean;
  remarks: string | null;
  createdAt: string;
}

export type M1LeavesType = 'YES' | 'NO' | 'YES_VIA_FORM';
export type M1DocumentStatus = 'NOT_STARTED' | 'UPLOADED' | 'UPDATED' | 'VALIDATION_REQUIRED' | 'VALIDATED';

export interface M1DocumentDto {
  documentId: string;
  ectdElementId: string;
  originalFilename: string;
  storedFilename: string;
  mimeType: string;
  fileSize: number;
  googleDriveFileId: string;
  googleDriveFolderId: string;
  uploadedByName: string;
  uploadedAt: string;
  documentVersion: number;
  isCurrentVersion: boolean;
  previousVersionId: string | null;
  documentStatus: M1DocumentStatus;
}

export interface M1ElementNodeDto {
  ectdElementId: string;
  displayLabel: string;
  parentElementId: string | null;
  leavesType: M1LeavesType;
  sortOrder: number;
  allowedFormats: string;
  status: M1DocumentStatus;
  documentCount: number;
  documents: M1DocumentDto[];
  formSubmissionsCount: number;
}

export interface M1FormSubmissionDto {
  id: string;
  formType: string;
  formDataJson: string;
  status: M1DocumentStatus;
  submittedByEmail: string;
  createdAt: string;
}

export interface M1TreeResponse {
  projectId: string;
  projectCode: string;
  projectName: string;
  isDemo: boolean;
  googleDriveConfigured: boolean;
  totalLeaves: number;
  completedLeaves: number;
  outstandingLeaves: number;
  elements: M1ElementNodeDto[];
  formSubmissions: M1FormSubmissionDto[];
}

export interface M1DocumentVersionDto {
  id: string;
  versionNumber: number;
  originalFilename: string;
  fileSize: number;
  uploadedByEmail: string;
  action: string;
  createdAt: string;
}

export interface ProjectDeletionRequest {
  id: string;
  projectId: string;
  projectCode: string;
  projectName: string;
  regionName: string;
  departmentName: string;
  clientName: string;
  requestedByUserId: string;
  requestedByName: string;
  requestedByEmail: string;
  reason: string | null;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  reviewedByAdminId: string | null;
  reviewedByAdminName: string | null;
  reviewNote: string | null;
  requestedAt: string;
  reviewedAt: string | null;
}

export interface EuM1DocumentDto {
  documentId: string;
  ectdElementId: string;
  originalFilename: string;
  storedFilename: string;
  mimeType: string;
  fileSize: number;
  googleDriveFileId: string;
  googleDriveFolderId: string;
  uploadedByName: string;
  uploadedAt: string;
  documentVersion: number;
  isCurrentVersion: boolean;
  previousVersionId: string | null;
  documentStatus: M1DocumentStatus;
  countryCode: string | null;
  languageCode: string | null;
  pidocType: string | null;
  checksum: string | null;
  checksumType: string | null;
  sequenceNumber: string | null;
  leafOperation: string | null;
  leafTitle: string | null;
}

export interface EuM1ElementNodeDto {
  elementKey: string;
  sectionNumber: string;
  displayLabel: string;
  xmlElementName: string;
  parentKey: string | null;
  folderPath: string;
  filePattern: string;
  leavesType: M1LeavesType;
  mandatory: boolean;
  countryRequired: boolean;
  languageRequired: boolean;
  pidocRequired: boolean;
  notes: string;
  sortOrder: number;
  allowedFormats: string;
  status: M1DocumentStatus;
  documentCount: number;
  documents: EuM1DocumentDto[];
}

export interface EuEnvelope {
  id: string;
  projectId: string;
  envelopeIdentifier: string;
  country: string;
  agencyCode: string;
  procedureType: string;
  submissionType: string;
  submissionMode: string | null;
  submissionNumber: string | null;
  procedureTrackingNumber: string;
  submissionUnitType: string;
  applicant: string;
  inventedName: string;
  inn: string | null;
  sequence: string;
  relatedSequence: string;
  submissionDescription: string | null;
  updatedByEmail: string;
  createdAt: string;
  updatedAt: string;
}

export interface EuM1TreeResponse {
  projectId: string;
  projectCode: string;
  projectName: string;
  googleDriveConfigured: boolean;
  specVersion: string;
  ectdVersion: string;
  dtdVersion: string;
  defaultSequence: string;
  totalLeaves: number;
  completedLeaves: number;
  outstandingLeaves: number;
  coverLetterMissing: boolean;
  elements: EuM1ElementNodeDto[];
  envelopes: EuEnvelope[];
}

export interface EuEnvelopePayload {
  country: string;
  agencyCode: string;
  procedureType: string;
  submissionType: string;
  submissionMode?: string;
  submissionNumber?: string;
  procedureTrackingNumber: string;
  submissionUnitType: string;
  applicant: string;
  inventedName: string;
  inn?: string;
  sequence: string;
  relatedSequence: string;
  submissionDescription?: string;
}

export interface JpM1DocumentDto {
  documentId: string;
  ectdElementId: string;
  originalFilename: string;
  storedFilename: string;
  mimeType: string;
  fileSize: number;
  googleDriveFileId: string;
  googleDriveFolderId: string;
  uploadedByName: string;
  uploadedAt: string;
  documentVersion: number;
  isCurrentVersion: boolean;
  previousVersionId: string | null;
  documentStatus: M1DocumentStatus;
  sequenceNumber: string | null;
}

export interface JpM1ElementNodeDto {
  ectdElementId: string;
  sectionNumber: string;
  displayLabel: string;
  parentElementId: string | null;
  leavesType: M1LeavesType;
  sortOrder: number;
  allowedFormats: string;
  status: M1DocumentStatus;
  documentCount: number;
  documents: JpM1DocumentDto[];
}

export interface JpM1TreeResponse {
  projectId: string;
  projectCode: string;
  projectName: string;
  templateName: string;
  ectdVersion: string;
  specificationLabel: string;
  sequenceNumber: string;
  googleDriveConfigured: boolean;
  totalLeaves: number;
  completedLeaves: number;
  outstandingLeaves: number;
  elements: JpM1ElementNodeDto[];
}
