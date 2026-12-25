package com.ectd.management.controller;

import com.ectd.management.domain.UserAccount;
import com.ectd.management.domain.UserGroup;
import com.ectd.management.domain.UserGroupMember;
import com.ectd.management.dto.GroupDtos;
import com.ectd.management.dto.UserDtos;
import com.ectd.management.repository.UserAccountRepository;
import com.ectd.management.repository.UserGroupMemberRepository;
import com.ectd.management.repository.UserGroupRepository;
import jakarta.validation.Valid;
import org.springframework.data.domain.Sort;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.*;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/api/admin/groups")
public class AdminGroupController {

    private final UserGroupRepository groupRepository;
    private final UserAccountRepository userRepository;
    private final UserGroupMemberRepository memberRepository;

    public AdminGroupController(
            UserGroupRepository groupRepository,
            UserAccountRepository userRepository,
            UserGroupMemberRepository memberRepository) {
        this.groupRepository = groupRepository;
        this.userRepository = userRepository;
        this.memberRepository = memberRepository;
    }

    @GetMapping
    public List<GroupDtos.GroupResponse> listGroups() {
        return groupRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream()
                .map(GroupDtos.GroupResponse::from)
                .toList();
    }

    @GetMapping("/available-users")
    public List<UserDtos.UserResponse> listAvailableUsers(@RequestParam(required = false) UUID excludeGroupId) {
        Set<UUID> assignedUserIds = (excludeGroupId == null
                ? memberRepository.findAll()
                : memberRepository.findByGroupIdNot(excludeGroupId))
                .stream()
                .map(m -> m.getUser().getId())
                .collect(Collectors.toSet());

        return userRepository.findAll(Sort.by(Sort.Direction.ASC, "fullName"))
                .stream()
                .filter(u -> !assignedUserIds.contains(u.getId()))
                .map(UserDtos.UserResponse::from)
                .toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    @Transactional
    public GroupDtos.GroupResponse createGroup(
            @AuthenticationPrincipal UserAccount admin,
            @Valid @RequestBody GroupDtos.GroupRequest request) {

        String trimmedName = request.name().trim();
        if (groupRepository.existsByNameIgnoreCase(trimmedName)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A group with this name already exists");
        }

        UserGroup group = new UserGroup();
        group.setName(trimmedName);
        group.setDescription(request.description() != null ? request.description().trim() : "");
        group.setMaxMembers(request.maxMembers());
        group.setCreatedBy(admin.getEmail());
        group.setUpdatedBy(admin.getEmail());

        List<UserGroupMember> members = buildAndValidateMembers(group, request.members(), request.maxMembers(), null);
        group.getMembers().addAll(members);

        return GroupDtos.GroupResponse.from(groupRepository.save(group));
    }

    @PutMapping("/{id}")
    @Transactional
    public GroupDtos.GroupResponse updateGroup(
            @PathVariable UUID id,
            @AuthenticationPrincipal UserAccount admin,
            @Valid @RequestBody GroupDtos.GroupRequest request) {

        UserGroup group = groupRepository.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Group not found"));

        String trimmedName = request.name().trim();
        if (!group.getName().equalsIgnoreCase(trimmedName) && groupRepository.existsByNameIgnoreCase(trimmedName)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "A group with this name already exists");
        }

        group.setName(trimmedName);
        group.setDescription(request.description() != null ? request.description().trim() : "");
        group.setMaxMembers(request.maxMembers());
        group.setUpdatedBy(admin.getEmail());

        group.getMembers().clear();
        groupRepository.flush();

        List<UserGroupMember> members = buildAndValidateMembers(group, request.members(), request.maxMembers(), id);
        group.getMembers().addAll(members);

        return GroupDtos.GroupResponse.from(groupRepository.save(group));
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteGroup(@PathVariable UUID id) {
        if (!groupRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Group not found");
        }
        groupRepository.deleteById(id);
    }

    private List<UserGroupMember> buildAndValidateMembers(
            UserGroup group,
            List<GroupDtos.GroupMemberInput> memberInputs,
            int maxMembers,
            UUID currentGroupId) {

        Map<UUID, GroupDtos.GroupMemberInput> uniqueByUserId = new LinkedHashMap<>();
        for (GroupDtos.GroupMemberInput input : memberInputs) {
            uniqueByUserId.put(input.userId(), input);
        }

        if (uniqueByUserId.size() > maxMembers) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Selected members (" + uniqueByUserId.size() + ") exceed the group limit of " + maxMembers
            );
        }

        Set<UUID> assignedInOtherGroups = (currentGroupId == null
                ? memberRepository.findAll()
                : memberRepository.findByGroupIdNot(currentGroupId))
                .stream()
                .map(m -> m.getUser().getId())
                .collect(Collectors.toSet());

        for (UUID userId : uniqueByUserId.keySet()) {
            if (assignedInOtherGroups.contains(userId)) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "One or more selected users already belong to another group"
                );
            }
        }

        Map<UUID, UserAccount> foundUsers = userRepository.findAllById(uniqueByUserId.keySet())
                .stream()
                .collect(Collectors.toMap(UserAccount::getId, u -> u));

        if (foundUsers.size() != uniqueByUserId.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "One or more selected users were not found");
        }

        List<UserGroupMember> result = new ArrayList<>();
        for (GroupDtos.GroupMemberInput input : uniqueByUserId.values()) {
            UserGroupMember member = new UserGroupMember();
            member.setGroup(group);
            member.setUser(foundUsers.get(input.userId()));
            member.setGroupRole(input.role());
            result.add(member);
        }
        return result;
    }
}
