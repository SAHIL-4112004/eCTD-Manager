package com.ectd.management.domain;

import jakarta.persistence.*;

import java.util.UUID;

@Entity
@Table(
        name = "fda_master_options",
        uniqueConstraints = @UniqueConstraint(columnNames = {"category", "name"})
)
public class FdaMasterOption {

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 40)
    private String category; // CENTER, APPLICATION, SUBMISSION

    @Column(nullable = false, length = 150)
    private String name;

    @Column(nullable = false)
    private int sortOrder = 0;

    @Column(nullable = false)
    private boolean active = true;

    public UUID getId() {
        return id;
    }

    public String getCategory() {
        return category;
    }

    public void setCategory(String category) {
        this.category = category;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public int getSortOrder() {
        return sortOrder;
    }

    public void setSortOrder(int sortOrder) {
        this.sortOrder = sortOrder;
    }

    public boolean isActive() {
        return active;
    }

    public void setActive(boolean active) {
        this.active = active;
    }
}
