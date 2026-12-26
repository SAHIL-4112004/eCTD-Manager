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
        Map<String, UserAccount> usersById = userRepository.findAll()
                .stream()
                .collect(Collectors.toMap(UserAccount::getId, u -> u));
        return groupRepository.findAll(Sort.by(Sort.Direction.DESC, "createdAt"))
                .stream()
                .map(g -> GroupDtos.GroupResponse.from(g, memberRepository.findByGroupId(g.getId()), usersById))
                .toList();
    }

    @GetMapping("/available-users")
    public List<UserDtos.UserResponse> listAvailableUsers(@RequestParam(required = false) String excludeGroupId) {
        Set<String> assignedUserIds = (excludeGroupId == null || excludeGroupId.isBlank()
                ? memberRepository.findAll()
                : memberRepository.findByGroupIdNot(excludeGroupId))
                .stream()
                .map(UserGroupMember::getUserId)
                .collect(Collectors.toSet());

        return userRepository.findAll(Sort.by(Sort.Direction.ASC, "fullName"))
                .stream()
                .filter(u -> !assignedUserIds.contains(u.getId()))
                .map(UserDtos.UserResponse::from)
                .toList();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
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

        UserGroup saved = groupRepository.save(group);
        List<UserGroupMember> members = buildAndValidateMembers(saved.getId(), request.members(), request.maxMembers(), null);
        memberRepository.saveAll(members);

        Map<String, UserAccount> usersById = userRepository.findAllById(
                members.stream().map(UserGroupMember::getUserId).toList())
                .stream().collect(Collectors.toMap(UserAccount::getId, u -> u));

        return GroupDtos.GroupResponse.from(saved, members, usersById);
    }

    @PutMapping("/{id}")
    public GroupDtos.GroupResponse updateGroup(
            @PathVariable String id,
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

        List<UserGroupMember> members = buildAndValidateMembers(group.getId(), request.members(), request.maxMembers(), id);
        memberRepository.deleteByGroupId(id);
        memberRepository.saveAll(members);

        UserGroup saved = groupRepository.save(group);
        Map<String, UserAccount> usersById = userRepository.findAllById(
                members.stream().map(UserGroupMember::getUserId).toList())
                .stream().collect(Collectors.toMap(UserAccount::getId, u -> u));

        return GroupDtos.GroupResponse.from(saved, members, usersById);
    }

    @DeleteMapping("/{id}")
    @ResponseStatus(HttpStatus.NO_CONTENT)
    public void deleteGroup(@PathVariable String id) {
        if (!groupRepository.existsById(id)) {
            throw new ResponseStatusException(HttpStatus.NOT_FOUND, "Group not found");
        }
        memberRepository.deleteByGroupId(id);
        groupRepository.deleteById(id);
    }

    private List<UserGroupMember> buildAndValidateMembers(
            String groupId,
            List<GroupDtos.GroupMemberInput> memberInputs,
            int maxMembers,
            String currentGroupId) {

        Map<String, GroupDtos.GroupMemberInput> uniqueByUserId = new LinkedHashMap<>();
        for (GroupDtos.GroupMemberInput input : memberInputs) {
            uniqueByUserId.put(input.userId(), input);
        }

        if (uniqueByUserId.size() > maxMembers) {
            throw new ResponseStatusException(
                    HttpStatus.BAD_REQUEST,
                    "Selected members (" + uniqueByUserId.size() + ") exceed the group limit of " + maxMembers
            );
        }

        Set<String> assignedInOtherGroups = (currentGroupId == null
                ? memberRepository.findAll()
                : memberRepository.findByGroupIdNot(currentGroupId))
                .stream()
                .map(UserGroupMember::getUserId)
                .collect(Collectors.toSet());

        for (String userId : uniqueByUserId.keySet()) {
            if (assignedInOtherGroups.contains(userId)) {
                throw new ResponseStatusException(
                        HttpStatus.CONFLICT,
                        "One or more selected users already belong to another group"
                );
            }
        }

        List<UserAccount> foundUsers = new ArrayList<>();
        userRepository.findAllById(uniqueByUserId.keySet()).forEach(foundUsers::add);
        if (foundUsers.size() != uniqueByUserId.size()) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "One or more selected users were not found");
        }

        List<UserGroupMember> result = new ArrayList<>();
        for (GroupDtos.GroupMemberInput input : uniqueByUserId.values()) {
            UserGroupMember member = new UserGroupMember();
            member.setGroupId(groupId);
            member.setUserId(input.userId());
            member.setGroupRole(input.role());
            result.add(member);
        }
        return result;
    }
}
