package com.travelai.backend.entity;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "places")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Place {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false)
    private String name;

    @Column(unique = true)
    private String landmarkCode;
    private String province;
    private Double latitude;
    private Double longitude;
    private Boolean localModelEnabled;
    @Column(columnDefinition = "TEXT")
    private String imageAttribution;

    @Column(length = 5000)
    private String description;

    @Column(columnDefinition = "TEXT")
    private String imageUrl;

    @Column(name = "hero_order")
    private Integer heroOrder;

    @Column(name = "hero_tagline", length = 600)
    private String heroTagline;

    @Column(name = "hero_accent", length = 32)
    private String heroAccent;
    @ElementCollection(fetch = FetchType.EAGER)
    @OrderColumn(name = "scene_order")
    // null means "not sent": an update that omits scenes must keep the stored ones.
    private java.util.List<ImmersiveScene> scenes;
}