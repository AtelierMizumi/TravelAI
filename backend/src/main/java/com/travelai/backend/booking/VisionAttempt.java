package com.travelai.backend.booking;

import jakarta.persistence.*;

@Entity
@Table(name="vision_attempts")
class VisionAttempt {
    @Id @Column(length=64) String id;
    @Column(nullable=false, length=64) String inputDigest;
    @Column(nullable=false) int responseStatus;
    @Column(length=64) String quotaRowId;
    @Column(columnDefinition="TEXT") String responseBody;
}
