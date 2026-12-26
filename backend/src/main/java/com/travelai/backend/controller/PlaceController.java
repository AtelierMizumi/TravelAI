package com.travelai.backend.controller;

import com.travelai.backend.catalog.CatalogDeleteGuard;
import com.travelai.backend.catalog.LandmarkCatalog;
import com.travelai.backend.catalog.SceneValidation;
import com.travelai.backend.entity.Place;
import com.travelai.backend.repository.PlaceRepository;
import com.travelai.backend.security.ApiSecurity;
import jakarta.persistence.EntityManager;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.context.request.RequestContextHolder;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Objects;
import java.util.regex.Pattern;

@RestController
@RequestMapping("/api/places")
public class PlaceController {

    private static final int DESCRIPTION_MAX_LEN = 5000;
    private static final int HERO_TAGLINE_MAX_LEN = 600;
    private static final int HERO_ACCENT_MAX_LEN = 32;
    private static final Pattern HERO_ACCENT_HEX = Pattern.compile("^#[0-9a-fA-F]{6}$");
    private static final Pattern LANDMARK_CODE_PATTERN = Pattern.compile("^[a-zA-Z0-9_-]{1,120}$");

    private final PlaceRepository repo;
    private final LandmarkCatalog catalog;
    private final CatalogDeleteGuard deleteGuard;
    private final EntityManager entityManager;

    public PlaceController(PlaceRepository repo, LandmarkCatalog catalog, CatalogDeleteGuard deleteGuard, EntityManager entityManager) {
        this.repo = repo;
        this.catalog = catalog;
        this.deleteGuard = deleteGuard;
        this.entityManager = entityManager;
    }

    private void acquireBookingBarrier() {
        entityManager.createNativeQuery("insert into booking_barrier(id) values (1) on conflict do nothing").executeUpdate();
        entityManager.createNativeQuery("select id from booking_barrier where id=1 for update").getSingleResult();
    }

    private static void requireAdminForHttpWrite() {
        if (RequestContextHolder.getRequestAttributes() instanceof org.springframework.web.context.request.ServletRequestAttributes attrs
                && !attrs.getRequest().getRequestURI().isEmpty()) {
            ApiSecurity.actor(attrs.getRequest()).requireAdmin();
        }
    }

    private static String cleanText(String value) {
        return value.replaceAll("[\\p{Cntrl}]+", " ").trim();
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
            grouped.computeIfAbsent(key, ignored -> new ArrayList<>()).add(place);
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
    public Map<String, Object> relatedServices(@PathVariable Long id) { return catalog.services(id); }

    @GetMapping("/{id}")
    public ResponseEntity<Place> get(@PathVariable Long id) {
        return repo.findById(id)
                .map(ResponseEntity::ok)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy địa danh."));
    }

    @Transactional
    @PutMapping("/{id}")
    public ResponseEntity<Place> update(@PathVariable Long id, @RequestBody(required = false) Place request) {
        requireAdminForHttpWrite();
        validatePlaceFields(request, false, id);
        Place place = repo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy địa danh."));

        if (request.getScenes() != null) place.setScenes(new ArrayList<>(request.getScenes()));
        if (request.getName() != null) place.setName(cleanText(request.getName()));
        if (request.getDescription() != null) place.setDescription(request.getDescription());
        if (request.getImageUrl() != null) place.setImageUrl(request.getImageUrl());
        if (request.getProvince() != null) place.setProvince(cleanText(request.getProvince()));
        if (request.getLandmarkCode() != null) {
            String code = request.getLandmarkCode().trim();
            place.setLandmarkCode(code.isEmpty() ? null : code);
        }
        if (request.getLatitude() != null) place.setLatitude(request.getLatitude());
        if (request.getLongitude() != null) place.setLongitude(request.getLongitude());
        if (request.getLocalModelEnabled() != null) place.setLocalModelEnabled(request.getLocalModelEnabled());
        if (request.getImageAttribution() != null) place.setImageAttribution(request.getImageAttribution());
        if (request.getHeroOrder() != null) place.setHeroOrder(request.getHeroOrder());
        if (request.getHeroTagline() != null) place.setHeroTagline(request.getHeroTagline());
        if (request.getHeroAccent() != null) place.setHeroAccent(request.getHeroAccent());

        return ResponseEntity.ok(repo.save(place));
    }

    @Transactional
    @PostMapping
    public ResponseEntity<Place> add(@RequestBody(required = false) Place request) {
        requireAdminForHttpWrite();
        validatePlaceFields(request, true, null);

        String landmarkCode = request.getLandmarkCode() == null ? null : request.getLandmarkCode().trim();
        Place created = Place.builder()
                .name(cleanText(request.getName()))
                .landmarkCode(landmarkCode != null && landmarkCode.isEmpty() ? null : landmarkCode)
                .province(request.getProvince() == null ? null : cleanText(request.getProvince()))
                .latitude(request.getLatitude())
                .longitude(request.getLongitude())
                .localModelEnabled(request.getLocalModelEnabled())
                .imageAttribution(request.getImageAttribution())
                .description(request.getDescription())
                .imageUrl(request.getImageUrl())
                .heroOrder(request.getHeroOrder())
                .heroTagline(request.getHeroTagline())
                .heroAccent(request.getHeroAccent())
                .scenes(request.getScenes() == null ? new ArrayList<>() : new ArrayList<>(request.getScenes()))
                .build();

        return ResponseEntity.ok(repo.save(created));
    }

    private void validatePlaceFields(Place place, boolean requireName, Long currentId) {
        if (place == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dữ liệu địa điểm không hợp lệ.");
        }
        if (requireName && (place.getName() == null || cleanText(place.getName()).isEmpty())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tên địa điểm phải từ 1 đến 200 ký tự.");
        }
        if (place.getName() != null) {
            String cleanName = cleanText(place.getName());
            if (cleanName.isEmpty() || cleanName.length() > 200) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tên địa điểm phải từ 1 đến 200 ký tự.");
            }
        }
        if (place.getProvince() != null && cleanText(place.getProvince()).length() > 255) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tỉnh/thành tối đa 255 ký tự.");
        }
        if (place.getDescription() != null && place.getDescription().length() > DESCRIPTION_MAX_LEN) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mô tả địa điểm tối đa 5000 ký tự.");
        }
        if (place.getLatitude() != null && (Double.isNaN(place.getLatitude()) || Double.isInfinite(place.getLatitude())
                || place.getLatitude() < -90.0 || place.getLatitude() > 90.0)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vĩ độ phải nằm trong khoảng -90 đến 90.");
        }
        if (place.getLongitude() != null && (Double.isNaN(place.getLongitude()) || Double.isInfinite(place.getLongitude())
                || place.getLongitude() < -180.0 || place.getLongitude() > 180.0)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Kinh độ phải nằm trong khoảng -180 đến 180.");
        }
        if (place.getLandmarkCode() != null && !place.getLandmarkCode().trim().isEmpty()) {
            String code = place.getLandmarkCode().trim();
            if (!LANDMARK_CODE_PATTERN.matcher(code).matches()) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mã địa danh không hợp lệ.");
            }
            repo.findByLandmarkCode(code).ifPresent(existing -> {
                if (!Objects.equals(existing.getId(), currentId)) {
                    throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Mã địa danh đã tồn tại.");
                }
            });
        }
        validateHero(place);
        SceneValidation.validate(place.getScenes());
    }

    private static void validateHero(Place place) {
        String tagline = place.getHeroTagline();
        if (tagline != null && tagline.length() > HERO_TAGLINE_MAX_LEN) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "heroTagline must not exceed 600 characters.");
        }
        String accent = place.getHeroAccent();
        if (accent != null && (accent.length() > HERO_ACCENT_MAX_LEN || !HERO_ACCENT_HEX.matcher(accent).matches())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "heroAccent must be a #RRGGBB hex color.");
        }
    }

    @Transactional
    @DeleteMapping("/{id}")
    public ResponseEntity<?> delete(@PathVariable Long id) {
        requireAdminForHttpWrite();
        acquireBookingBarrier();
        entityManager.clear();
        Place place = repo.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND, "Không tìm thấy địa danh."));
        if (deleteGuard.inUse(place)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, CatalogDeleteGuard.PLACE_MESSAGE);
        }
        repo.deleteById(id);
        return ResponseEntity.ok(Map.of("message", "Place deleted successfully"));
    }
}