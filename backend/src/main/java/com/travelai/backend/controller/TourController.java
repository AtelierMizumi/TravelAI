package com.travelai.backend.controller;

import com.travelai.backend.catalog.CatalogDeleteGuard;
import com.travelai.backend.entity.Tour;
import com.travelai.backend.repository.TourRepository;
import com.travelai.backend.security.ApiSecurity;
import jakarta.persistence.EntityManager;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.Locale;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/tours")
public class TourController {

    private static final Set<String> ALLOWED_STATUSES = Set.of("active", "inactive");
    private static final double MAX_CATALOG_PRICE = 10_000_000_000.0;

    private final TourRepository tourRepository;
    private final CatalogDeleteGuard deleteGuard;
    private final EntityManager entityManager;

    public TourController(TourRepository tourRepository, CatalogDeleteGuard deleteGuard, EntityManager entityManager) {
        this.entityManager = entityManager;
        this.tourRepository = tourRepository;
        this.deleteGuard = deleteGuard;
    }

    @GetMapping
    public ResponseEntity<?> getAllTours() {
        return ResponseEntity.ok(
                tourRepository.findAllByOrderByIdDesc().stream().filter(item -> "active".equalsIgnoreCase(item.getStatus())).toList()
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getTourById(@PathVariable Long id) {
        Tour tour = tourRepository.findById(id).orElse(null);

        if (tour == null || !"active".equalsIgnoreCase(tour.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tour not found");
        }

        return ResponseEntity.ok(tour);
    }

    private static String cleanText(String value) {
        return value.replaceAll("[\\p{Cntrl}]+", " ").trim();
    }

    private static void validateTourFields(Tour request, boolean requireName) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dữ liệu tour không hợp lệ");
        }
        if (requireName && (request.getName() == null || cleanText(request.getName()).isEmpty())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vui lòng nhập tên tour");
        }
        if (request.getName() != null) {
            String cleanName = cleanText(request.getName());
            if (cleanName.isEmpty() || cleanName.length() > 200) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tên tour phải từ 1 đến 200 ký tự");
            }
        }
        if (request.getLocation() != null && cleanText(request.getLocation()).length() > 255) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Địa điểm tour tối đa 255 ký tự");
        }
        if (request.getProvince() != null && cleanText(request.getProvince()).length() > 255) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tỉnh/thành tối đa 255 ký tự");
        }
        if (request.getPrice() != null && (Double.isNaN(request.getPrice()) || Double.isInfinite(request.getPrice())
                || request.getPrice() < 0 || request.getPrice() > MAX_CATALOG_PRICE)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Giá tour phải từ 0 đến 10.000.000.000");
        }
        if (request.getRating() != null && (Double.isNaN(request.getRating()) || Double.isInfinite(request.getRating())
                || request.getRating() < 0 || request.getRating() > 5)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Điểm đánh giá tour phải từ 0 đến 5");
        }
        if (request.getDurationDays() != null && (request.getDurationDays() < 1 || request.getDurationDays() > 365)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Thời lượng tour phải từ 1 đến 365 ngày");
        }
        if (request.getMaxGuests() != null && (request.getMaxGuests() < 1 || request.getMaxGuests() > 1000)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Số khách tối đa phải từ 1 đến 1000");
        }
        if (request.getStatus() != null && !ALLOWED_STATUSES.contains(request.getStatus().trim().toLowerCase(Locale.ROOT))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Trạng thái tour không hợp lệ");
        }
    }

    private void acquireBookingBarrier() {
        entityManager.createNativeQuery("insert into booking_barrier(id) values (1) on conflict do nothing").executeUpdate();
        entityManager.createNativeQuery("select id from booking_barrier where id=1 for update").getSingleResult();
    }

    @Transactional
    @PostMapping
    public ResponseEntity<?> createTour(@RequestBody(required = false) Tour request) {
        ApiSecurity.currentActor().requireAdmin();
        validateTourFields(request, true);

        Tour tour = Tour.builder()
                .name(cleanText(request.getName()))
                .location(request.getLocation() == null ? null : cleanText(request.getLocation()))
                .province(request.getProvince() == null ? null : cleanText(request.getProvince()))
                .rating(request.getRating() == null ? 5.0 : request.getRating())
                .price(request.getPrice() == null ? 0.0 : request.getPrice())
                .durationDays(request.getDurationDays() == null ? 1 : request.getDurationDays())
                .maxGuests(request.getMaxGuests() == null ? 1 : request.getMaxGuests())
                .status(request.getStatus() == null ? "active" : request.getStatus().trim().toLowerCase(Locale.ROOT))
                .description(request.getDescription())
                .image(request.getImage())
                .build();

        return ResponseEntity.ok(tourRepository.save(tour));
    }

    @Transactional
    @PutMapping("/{id}")
    public ResponseEntity<?> updateTour(
            @PathVariable Long id,
            @RequestBody(required = false) Tour request
    ) {
        ApiSecurity.currentActor().requireAdmin();
        validateTourFields(request, false);
        acquireBookingBarrier();
        entityManager.clear();
        Tour tour = tourRepository.findById(id).orElse(null);

        if (tour == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tour not found");
        }

        if (request.getName() != null) tour.setName(cleanText(request.getName()));
        if (request.getLocation() != null) tour.setLocation(cleanText(request.getLocation()));
        if (request.getProvince() != null) tour.setProvince(cleanText(request.getProvince()));
        if (request.getRating() != null) tour.setRating(request.getRating());
        if (request.getPrice() != null) tour.setPrice(request.getPrice());
        if (request.getDurationDays() != null) tour.setDurationDays(request.getDurationDays());
        if (request.getMaxGuests() != null) tour.setMaxGuests(request.getMaxGuests());
        if (request.getStatus() != null) tour.setStatus(request.getStatus().trim().toLowerCase(Locale.ROOT));
        if (request.getDescription() != null) tour.setDescription(request.getDescription());
        if (request.getImage() != null) tour.setImage(request.getImage());

        return ResponseEntity.ok(tourRepository.save(tour));
    }

    @Transactional
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteTour(@PathVariable Long id) {
        ApiSecurity.currentActor().requireAdmin();
        acquireBookingBarrier();
        entityManager.clear();
        Tour tour = tourRepository.findById(id).orElse(null);

        if (tour == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tour not found");
        }

        if (deleteGuard.inUse(tour)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, CatalogDeleteGuard.MESSAGE);
        }

        tourRepository.delete(tour);

        return ResponseEntity.ok(
                Map.of("message", "Delete tour successfully")
        );
    }
}