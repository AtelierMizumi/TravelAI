package com.travelai.backend.controller;

import com.travelai.backend.entity.Place;
import com.travelai.backend.catalog.CatalogDeleteGuard;
import com.travelai.backend.catalog.LandmarkCatalog;
import com.travelai.backend.repository.PlaceRepository;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/places")
public class PlaceController {

    private static final int HERO_TAGLINE_MAX_LEN = 600;
    private static final int HERO_ACCENT_MAX_LEN = 32;
    private static final Pattern HERO_ACCENT_HEX = Pattern.compile("^#[0-9a-fA-F]{6}$");

    private final PlaceRepository repo;
    private final LandmarkCatalog catalog;
    private final CatalogDeleteGuard deleteGuard;

    public PlaceController(PlaceRepository repo, LandmarkCatalog catalog, CatalogDeleteGuard deleteGuard) {
        this.repo = repo;
        this.catalog = catalog;
        this.deleteGuard = deleteGuard;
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
    public ResponseEntity<Place> update(@PathVariable Long id, @RequestBody(required = false) Place request) {
        if (request == null) return ResponseEntity.badRequest().build();
        if (request.getName() != null && (request.getName().isBlank() || request.getName().trim().length() > 200)) {
            throw new IllegalArgumentException("Tên địa điểm phải từ 1 đến 200 ký tự.");
        }
        validateHero(request);
        return repo.findById(id).map(place -> {
            com.travelai.backend.catalog.SceneValidation.validate(request.getScenes());
            if (request.getScenes() != null) place.setScenes(request.getScenes());
            if (request.getName() != null) place.setName(request.getName().trim());
            if (request.getDescription() != null) place.setDescription(request.getDescription());
            if (request.getImageUrl() != null) place.setImageUrl(request.getImageUrl());
            if (request.getProvince() != null) place.setProvince(request.getProvince());
            if (request.getHeroOrder() != null) place.setHeroOrder(request.getHeroOrder());
            if (request.getHeroTagline() != null) place.setHeroTagline(request.getHeroTagline());
            if (request.getHeroAccent() != null) place.setHeroAccent(request.getHeroAccent());
            return ResponseEntity.ok(repo.save(place));
        }).orElseGet(() -> ResponseEntity.notFound().build());
    }

    @PostMapping
    public ResponseEntity<Place> add(@RequestBody(required = false) Place place) {
        if (place == null || place.getName() == null || place.getName().isBlank() || place.getName().trim().length() > 200) {
            throw new IllegalArgumentException("Tên địa điểm phải từ 1 đến 200 ký tự.");
        }
        place.setName(place.getName().trim());
        com.travelai.backend.catalog.SceneValidation.validate(place.getScenes());
        validateHero(place);
        return ResponseEntity.ok(repo.save(place));
    }

    private static void validateHero(Place place) {
        if (place == null) return;
        String tagline = place.getHeroTagline();
        if (tagline != null && tagline.length() > HERO_TAGLINE_MAX_LEN) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "heroTagline must not exceed 600 characters.");
        }
        String accent = place.getHeroAccent();
        if (accent != null && (accent.length() > HERO_ACCENT_MAX_LEN || !HERO_ACCENT_HEX.matcher(accent).matches())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "heroAccent must be a #RRGGBB hex color.");
        }
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        Place place = repo.findById(id).orElse(null);
        if (place == null) return ResponseEntity.notFound().build();
        if (deleteGuard.inUse(place)) {
            return ResponseEntity.status(HttpStatus.CONFLICT)
                    .body(Map.of("message", CatalogDeleteGuard.PLACE_MESSAGE));
        }
        repo.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Place deleted successfully"));
    }
}