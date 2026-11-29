package com.travelai.backend.controller;

import com.travelai.backend.entity.Place;
import com.travelai.backend.catalog.LandmarkCatalog;
import com.travelai.backend.repository.PlaceRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;

@RestController
@RequestMapping("/api/places")
public class PlaceController {

    private final PlaceRepository repo;
    private final LandmarkCatalog catalog;

    public PlaceController(PlaceRepository repo, LandmarkCatalog catalog) {
        this.repo = repo;
        this.catalog = catalog;
    }

    @GetMapping
    public List<Place> getAll() {
        return repo.findAll().stream()
                .sorted(Comparator
                        .comparing(Place::getHeroOrder, Comparator.nullsLast(Integer::compareTo))
                        .thenComparing(Place::getId, Comparator.nullsLast(Long::compareTo)))
                .toList();
    }

    @GetMapping("/provinces")
    public List<Map<String, Object>> provinces() {
        Map<String, List<Place>> grouped = new LinkedHashMap<>();
        for (Place place : getAll()) {
            String key = (place.getProvince() == null || place.getProvince().isBlank())
                    ? "Khác"
                    : place.getProvince().trim();
            grouped.computeIfAbsent(key, ignored -> new java.util.ArrayList<>()).add(place);
        }
        return grouped.entrySet().stream().map(entry -> {
            List<Place> list = entry.getValue();
            Place lead = list.getFirst();
            Map<String, Object> dto = new LinkedHashMap<>();
            dto.put("province", entry.getKey());
            dto.put("placeCount", list.size());
            dto.put("heroOrder", lead.getHeroOrder());
            dto.put("heroTagline", lead.getHeroTagline());
            dto.put("heroAccent", lead.getHeroAccent());
            dto.put("heroImageUrl", lead.getImageUrl());
            dto.put("places", list);
            return dto;
        }).toList();
    }

    @GetMapping("/resolve")
    public Place resolve(@RequestParam String landmarkCode) { return catalog.resolve(landmarkCode); }

    @GetMapping("/{id}/services")
    public java.util.Map<String,Object> relatedServices(@PathVariable Long id) { return catalog.services(id); }

    @GetMapping("/{id}")
    public ResponseEntity<Place> get(@PathVariable Long id) {
        return repo.findById(id).map(ResponseEntity::ok).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}")
    public ResponseEntity<Place> update(@PathVariable Long id, @RequestBody Place request) {
        return repo.findById(id).map(place -> {
            com.travelai.backend.catalog.SceneValidation.validate(request.getScenes());
            if (request.getScenes() != null) place.setScenes(request.getScenes());
            place.setName(request.getName());
            place.setDescription(request.getDescription());
            place.setImageUrl(request.getImageUrl());
            if (request.getProvince() != null) place.setProvince(request.getProvince());
            if (request.getHeroOrder() != null) place.setHeroOrder(request.getHeroOrder());
            if (request.getHeroTagline() != null) place.setHeroTagline(request.getHeroTagline());
            if (request.getHeroAccent() != null) place.setHeroAccent(request.getHeroAccent());
            return ResponseEntity.ok(repo.save(place));
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Place> add(@RequestBody Place place) {
        com.travelai.backend.catalog.SceneValidation.validate(place.getScenes());
        return ResponseEntity.ok(repo.save(place));
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable Long id) {
        repo.deleteById(id);
        return ResponseEntity.ok().build();
    }
}