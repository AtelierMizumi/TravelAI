package com.travelai.backend.controller;

import com.travelai.backend.catalog.CatalogDeleteGuard;
import com.travelai.backend.catalog.SceneValidation;
import com.travelai.backend.entity.Hotel;
import com.travelai.backend.repository.HotelRepository;
import com.travelai.backend.security.ApiSecurity;
import jakarta.persistence.EntityManager;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.server.ResponseStatusException;

import java.util.ArrayList;
import java.util.Locale;
import java.util.Map;
import java.util.Set;

@RestController
@RequestMapping("/api/hotels")
public class HotelController {

    private static final Set<String> ALLOWED_STATUSES = Set.of("active", "inactive");
    private static final double MAX_CATALOG_PRICE = 10_000_000_000.0;

    private final HotelRepository hotelRepository;
    private final CatalogDeleteGuard deleteGuard;
    private final EntityManager entityManager;

    public HotelController(HotelRepository hotelRepository, CatalogDeleteGuard deleteGuard, EntityManager entityManager) {
        this.entityManager = entityManager;
        this.hotelRepository = hotelRepository;
        this.deleteGuard = deleteGuard;
    }

    @GetMapping
    public ResponseEntity<?> getAllHotels() {
        return ResponseEntity.ok(
                hotelRepository.findAllByOrderByIdDesc().stream().filter(item -> "active".equalsIgnoreCase(item.getStatus())).toList()
        );
    }

    private static String cleanText(String value) {
        return value.replaceAll("[\\p{Cntrl}]+", " ").trim();
    }

    private static void validateHotelFields(Hotel request, boolean requireName) {
        if (request == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Dữ liệu khách sạn không hợp lệ");
        }
        if (requireName && (request.getName() == null || cleanText(request.getName()).isEmpty())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Vui lòng nhập tên khách sạn");
        }
        if (request.getName() != null) {
            String cleanName = cleanText(request.getName());
            if (cleanName.isEmpty() || cleanName.length() > 200) {
                throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tên khách sạn phải từ 1 đến 200 ký tự");
            }
        }
        if (request.getLocation() != null && cleanText(request.getLocation()).length() > 255) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Địa điểm khách sạn tối đa 255 ký tự");
        }
        if (request.getProvince() != null && cleanText(request.getProvince()).length() > 255) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Tỉnh/thành tối đa 255 ký tự");
        }
        if (request.getPrice() != null && (Double.isNaN(request.getPrice()) || Double.isInfinite(request.getPrice())
                || request.getPrice() < 0 || request.getPrice() > MAX_CATALOG_PRICE)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Giá phòng phải từ 0 đến 10.000.000.000");
        }
        if (request.getRating() != null && (Double.isNaN(request.getRating()) || Double.isInfinite(request.getRating())
                || request.getRating() < 0 || request.getRating() > 5)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Điểm đánh giá khách sạn phải từ 0 đến 5");
        }
        if (request.getRooms() != null && (request.getRooms() < 1 || request.getRooms() > 5000)) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Số lượng phòng phải từ 1 đến 5000");
        }
        if (request.getStatus() != null && !ALLOWED_STATUSES.contains(request.getStatus().trim().toLowerCase(Locale.ROOT))) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Trạng thái khách sạn không hợp lệ");
        }
        SceneValidation.validate(request.getScenes());
    }

    private void acquireBookingBarrier() {
        entityManager.createNativeQuery("insert into booking_barrier(id) values (1) on conflict do nothing").executeUpdate();
        entityManager.createNativeQuery("select id from booking_barrier where id=1 for update").getSingleResult();
    }

    @Transactional
    @PostMapping
    public ResponseEntity<?> createHotel(@RequestBody(required = false) Hotel request) {
        ApiSecurity.currentActor().requireAdmin();
        validateHotelFields(request, true);

        Hotel hotel = Hotel.builder()
                .name(cleanText(request.getName()))
                .location(request.getLocation() == null ? null : cleanText(request.getLocation()))
                .province(request.getProvince() == null ? null : cleanText(request.getProvince()))
                .rating(request.getRating() == null ? 5.0 : request.getRating())
                .rooms(request.getRooms() == null ? 1 : request.getRooms())
                .price(request.getPrice() == null ? 0.0 : request.getPrice())
                .status(request.getStatus() == null ? "active" : request.getStatus().trim().toLowerCase(Locale.ROOT))
                .scenes(request.getScenes() == null ? new ArrayList<>() : new ArrayList<>(request.getScenes()))
                .image(request.getImage())
                .build();

        return ResponseEntity.ok(hotelRepository.save(hotel));
    }

    @Transactional
    @PutMapping("/{id}")
    public ResponseEntity<?> updateHotel(
            @PathVariable Long id,
            @RequestBody(required = false) Hotel request
    ) {
        ApiSecurity.currentActor().requireAdmin();
        validateHotelFields(request, false);
        acquireBookingBarrier();
        entityManager.clear();
        Hotel hotel = hotelRepository.findById(id).orElse(null);

        if (hotel == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Hotel not found");
        }

        if (request.getScenes() != null) hotel.setScenes(new ArrayList<>(request.getScenes()));
        if (request.getName() != null) hotel.setName(cleanText(request.getName()));
        if (request.getLocation() != null) hotel.setLocation(cleanText(request.getLocation()));
        if (request.getProvince() != null) hotel.setProvince(cleanText(request.getProvince()));
        if (request.getRating() != null) hotel.setRating(request.getRating());
        if (request.getRooms() != null) hotel.setRooms(request.getRooms());
        if (request.getPrice() != null) hotel.setPrice(request.getPrice());
        if (request.getStatus() != null) hotel.setStatus(request.getStatus().trim().toLowerCase(Locale.ROOT));
        if (request.getImage() != null) hotel.setImage(request.getImage());

        return ResponseEntity.ok(hotelRepository.save(hotel));
    }

    @Transactional
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteHotel(@PathVariable Long id) {
        ApiSecurity.currentActor().requireAdmin();
        acquireBookingBarrier();
        entityManager.clear();
        Hotel hotel = hotelRepository.findById(id).orElse(null);

        if (hotel == null) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Hotel not found");
        }

        if (deleteGuard.inUse(hotel)) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, CatalogDeleteGuard.MESSAGE);
        }

        hotelRepository.delete(hotel);

        return ResponseEntity.ok(
                Map.of("message", "Delete hotel successfully")
        );
    }

    @GetMapping("/{id}")
    public ResponseEntity<?> getHotelById(@PathVariable Long id) {
        Hotel hotel = hotelRepository.findById(id).orElse(null);

        if (hotel == null || !"active".equalsIgnoreCase(hotel.getStatus())) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Hotel not found");
        }

        return ResponseEntity.ok(hotel);
    }
}
