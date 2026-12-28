package com.travelai.backend.catalog;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.travelai.backend.entity.Hotel;
import com.travelai.backend.entity.ImmersiveScene;
import com.travelai.backend.entity.Place;
import com.travelai.backend.entity.Tour;
import com.travelai.backend.entity.User;
import com.travelai.backend.repository.HotelRepository;
import com.travelai.backend.repository.PlaceRepository;
import com.travelai.backend.repository.TourRepository;
import com.travelai.backend.repository.UserRepository;
import com.travelai.backend.security.PasswordHashes;
import com.travelai.backend.security.SessionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultMatcher;
import org.springframework.transaction.PlatformTransactionManager;
import org.springframework.transaction.TransactionDefinition;
import org.springframework.transaction.support.TransactionTemplate;

import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.CountDownLatch;
import java.util.concurrent.ExecutorService;
import java.util.concurrent.Executors;
import java.util.concurrent.Future;
import java.util.concurrent.TimeUnit;
import java.util.concurrent.TimeoutException;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class CatalogValidationIntegrationTest {

    @Autowired MockMvc mvc;
    @Autowired UserRepository users;
    @Autowired TourRepository tours;
    @Autowired HotelRepository hotels;
    @Autowired PlaceRepository places;
    @Autowired SessionService sessions;
    @Autowired JdbcTemplate jdbc;
    @Autowired PlatformTransactionManager txManager;
    @Autowired ObjectMapper json;

    long adminId;
    String adminBearer;
    String travelerBearer;

    private static ResultMatcher problemJson() {
        return content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON);
    }

    @BeforeEach
    void setUp() {
        User admin = users.saveAndFlush(User.builder()
                .name("Catalog Admin")
                .email("catalog-admin-" + UUID.randomUUID() + "@travelai.test")
                .password(PasswordHashes.encode("CatalogPass#123"))
                .role("ADMIN")
                .build());
        adminId = admin.getId();
        adminBearer = "Bearer " + sessions.login(admin.getEmail(), "CatalogPass#123").get("token");

        User traveler = users.saveAndFlush(User.builder()
                .name("Catalog Traveler")
                .email("catalog-user-" + UUID.randomUUID() + "@travelai.test")
                .password(PasswordHashes.encode("TravelerPass#123"))
                .role("USER")
                .build());
        travelerBearer = "Bearer " + sessions.login(traveler.getEmail(), "TravelerPass#123").get("token");
    }

    @Test
    void tourPartialUpdatePreservesAllStoredFieldsAndRejectsOutOfRangePayloadsWithoutDbChanges() throws Exception {
        Map<String, Object> createPayload = new HashMap<>();
        createPayload.put("name", "  Tour Huế\nCổ Kính  ");
        createPayload.put("location", "Kinh thành Huế");
        createPayload.put("province", "Thừa Thiên Huế");
        createPayload.put("price", 850_000.0);
        createPayload.put("rating", 4.7);
        createPayload.put("durationDays", 3);
        createPayload.put("maxGuests", 12);
        createPayload.put("status", " ACTIVE ");
        createPayload.put("description", "Hành trình di sản cố đô");
        createPayload.put("image", "https://example.org/hue-tour.jpg");

        String created = mvc.perform(post("/api/tours")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(createPayload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Tour Huế Cổ Kính"))
                .andExpect(jsonPath("$.status").value("active"))
                .andReturn().getResponse().getContentAsString();
        long tourId = json.readTree(created).get("id").asLong();

        // Partial update with only name preserves every omitted field in PostgreSQL
        mvc.perform(put("/api/tours/" + tourId)
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("name", "Tour Huế\tDi Sản"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Tour Huế Di Sản"))
                .andExpect(jsonPath("$.location").value("Kinh thành Huế"))
                .andExpect(jsonPath("$.province").value("Thừa Thiên Huế"))
                .andExpect(jsonPath("$.status").value("active"))
                .andExpect(jsonPath("$.price").value(850_000.0))
                .andExpect(jsonPath("$.rating").value(4.7))
                .andExpect(jsonPath("$.durationDays").value(3))
                .andExpect(jsonPath("$.maxGuests").value(12))
                .andExpect(jsonPath("$.description").value("Hành trình di sản cố đô"))
                .andExpect(jsonPath("$.image").value("https://example.org/hue-tour.jpg"));

        // Invalid create and update payloads must return 400 Problem Details and leave DB untouched
        long tourCountBeforeInvalid = tours.count();
        mvc.perform(post("/api/tours")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("null"))
                .andExpect(status().isBadRequest()).andExpect(problemJson());

        List<Map<String, Object>> invalidUpdates = List.of(
                Map.of("name", "   "),
                Map.of("name", "\u0000\n\t"),
                Map.of("name", "T".repeat(201)),
                Map.of("name", "Should Not Persist", "location", "L".repeat(256)),
                Map.of("name", "Should Not Persist", "province", "P".repeat(256)),
                Map.of("name", "Should Not Persist", "price", -100),
                Map.of("name", "Should Not Persist", "price", 10_000_000_001.0),
                Map.of("name", "Should Not Persist", "rating", -0.1),
                Map.of("name", "Should Not Persist", "rating", 6.5),
                Map.of("name", "Should Not Persist", "durationDays", 0),
                Map.of("name", "Should Not Persist", "durationDays", 366),
                Map.of("name", "Should Not Persist", "maxGuests", 0),
                Map.of("name", "Should Not Persist", "maxGuests", 1001),
                Map.of("name", "Should Not Persist", "status", "archived")
        );

        for (Map<String, Object> badBody : invalidUpdates) {
            mvc.perform(put("/api/tours/" + tourId)
                            .header("Authorization", adminBearer)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json.writeValueAsString(badBody)))
                    .andExpect(status().isBadRequest())
                    .andExpect(problemJson());
        }
        mvc.perform(put("/api/tours/" + tourId)
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("null"))
                .andExpect(status().isBadRequest()).andExpect(problemJson());
        mvc.perform(put("/api/tours/999999999")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("name", "Missing Tour"))))
                .andExpect(status().isBadRequest()).andExpect(problemJson());

        assertEquals(tourCountBeforeInvalid, tours.count());
        Tour persisted = tours.findById(tourId).orElseThrow();
        assertEquals("Tour Huế Di Sản", persisted.getName());
        assertEquals("Kinh thành Huế", persisted.getLocation());
        assertEquals("Thừa Thiên Huế", persisted.getProvince());
        assertEquals(850_000.0, persisted.getPrice());
        assertEquals(4.7, persisted.getRating());
        assertEquals(3, persisted.getDurationDays());
        assertEquals(12, persisted.getMaxGuests());
        assertEquals("active", persisted.getStatus());
        assertEquals("Hành trình di sản cố đô", persisted.getDescription());
        assertEquals("https://example.org/hue-tour.jpg", persisted.getImage());
    }

    @Test
    void hotelPartialUpdatePreservesStoredFieldsAndScenesAndRejectsInvalidBoundsWithoutDbChanges() throws Exception {
        Map<String, Object> scene = Map.of(
                "label", "Sảnh chính",
                "panoramaUrl", "https://example.org/lobby-360.jpg",
                "attribution", "TravelAI Studio · licensed",
                "sourceUrl", "https://example.org/license",
                "category", "building"
        );
        Map<String, Object> createHotelPayload = new HashMap<>();
        createHotelPayload.put("name", "  Khách sạn\tSông Hàn  ");
        createHotelPayload.put("location", "Bạch Đằng, Hải Châu");
        createHotelPayload.put("province", "Đà Nẵng");
        createHotelPayload.put("price", 1_200_000.0);
        createHotelPayload.put("rating", 4.8);
        createHotelPayload.put("rooms", 8);
        createHotelPayload.put("status", " ACTIVE ");
        createHotelPayload.put("image", "https://example.org/song-han.jpg");
        createHotelPayload.put("scenes", List.of(scene));

        String createdHotel = mvc.perform(post("/api/hotels")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(createHotelPayload)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Khách sạn Sông Hàn"))
                .andExpect(jsonPath("$.status").value("active"))
                .andReturn().getResponse().getContentAsString();
        long hotelId = json.readTree(createdHotel).get("id").asLong();

        mvc.perform(put("/api/hotels/" + hotelId)
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("name", "Khách sạn Sông Hàn\nRiverside"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Khách sạn Sông Hàn Riverside"))
                .andExpect(jsonPath("$.location").value("Bạch Đằng, Hải Châu"))
                .andExpect(jsonPath("$.province").value("Đà Nẵng"))
                .andExpect(jsonPath("$.status").value("active"))
                .andExpect(jsonPath("$.price").value(1_200_000.0))
                .andExpect(jsonPath("$.rating").value(4.8))
                .andExpect(jsonPath("$.rooms").value(8))
                .andExpect(jsonPath("$.image").value("https://example.org/song-han.jpg"))
                .andExpect(jsonPath("$.scenes[0].label").value("Sảnh chính"));

        long hotelCountBeforeInvalid = hotels.count();
        mvc.perform(post("/api/hotels")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("null"))
                .andExpect(status().isBadRequest()).andExpect(problemJson());

        Map<String, Object> badScene = Map.of(
                "label", "Unsafe",
                "panoramaUrl", "javascript:alert(1)",
                "attribution", "x",
                "category", "room"
        );
        List<Map<String, Object>> invalidHotelUpdates = List.of(
                Map.of("name", "   "),
                Map.of("name", "\u0000"),
                Map.of("name", "H".repeat(201)),
                Map.of("name", "Should Not Save", "location", "L".repeat(256)),
                Map.of("name", "Should Not Save", "province", "P".repeat(256)),
                Map.of("name", "Should Not Save", "price", -1),
                Map.of("name", "Should Not Save", "price", 10_000_000_001.0),
                Map.of("name", "Should Not Save", "rating", -0.5),
                Map.of("name", "Should Not Save", "rating", 5.1),
                Map.of("name", "Should Not Save", "rooms", 0),
                Map.of("name", "Should Not Save", "rooms", 5001),
                Map.of("name", "Should Not Save", "status", "suspended"),
                Map.of("name", "Should Not Save", "scenes", List.of(badScene))
        );
        for (Map<String, Object> badBody : invalidHotelUpdates) {
            mvc.perform(put("/api/hotels/" + hotelId)
                            .header("Authorization", adminBearer)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json.writeValueAsString(badBody)))
                    .andExpect(status().isBadRequest())
                    .andExpect(problemJson());
        }

        assertEquals(hotelCountBeforeInvalid, hotels.count());
        Hotel persisted = hotels.findById(hotelId).orElseThrow();
        assertEquals("Khách sạn Sông Hàn Riverside", persisted.getName());
        assertEquals("Bạch Đằng, Hải Châu", persisted.getLocation());
        assertEquals("Đà Nẵng", persisted.getProvince());
        assertEquals(1_200_000.0, persisted.getPrice());
        assertEquals(4.8, persisted.getRating());
        assertEquals(8, persisted.getRooms());
        assertEquals("active", persisted.getStatus());
        assertEquals("https://example.org/song-han.jpg", persisted.getImage());
        assertEquals(List.of("Sảnh chính"), persisted.getScenes().stream().map(ImmersiveScene::getLabel).toList());
    }

    @Test
    void placePartialUpdateBoundsDuplicateLandmarkGuardAndMissing404WorkWithoutDbSideEffects() throws Exception {
        String code1 = "place_audit_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);
        String code2 = "place_other_" + UUID.randomUUID().toString().replace("-", "").substring(0, 12);

        Map<String, Object> scene = Map.of(
                "label", "Cổng chính",
                "panoramaUrl", "https://example.org/gate-360.jpg",
                "attribution", "TravelAI Studio · licensed",
                "sourceUrl", "https://example.org/license",
                "category", "area"
        );
        Map<String, Object> createPlace = new HashMap<>();
        createPlace.put("name", "  Danh thắng\nNgũ Hành Sơn  ");
        createPlace.put("landmarkCode", code1);
        createPlace.put("province", "Đà Nẵng");
        createPlace.put("latitude", 16.0038);
        createPlace.put("longitude", 108.2631);
        createPlace.put("localModelEnabled", true);
        createPlace.put("imageAttribution", "TravelAI Archive");
        createPlace.put("description", "Quần thể núi đá vôi ven biển.");
        createPlace.put("imageUrl", "https://example.org/ngu-hanh-son.jpg");
        createPlace.put("heroOrder", 4);
        createPlace.put("heroTagline", "Non nước hữu tình");
        createPlace.put("heroAccent", "#2A9D8F");
        createPlace.put("scenes", List.of(scene));

        String createdBody = mvc.perform(post("/api/places")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(createPlace)))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Danh thắng Ngũ Hành Sơn"))
                .andReturn().getResponse().getContentAsString();
        long placeId = json.readTree(createdBody).get("id").asLong();

        // The second place has no province on purpose: it is deleted below, and the delete guard
        // refuses places whose region has active services left in the shared database by other tests.
        // Client-supplied id on POST must not overwrite an existing Place (Mass Assignment defense)
        String secondBody = mvc.perform(post("/api/places")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "id", placeId,
                                "name", "Địa điểm Độc lập",
                                "landmarkCode", code2
                        ))))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        long secondPlaceId = json.readTree(secondBody).get("id").asLong();
        assertNotEquals(placeId, secondPlaceId);

        // Partial update with only name preserves all omitted metadata, coordinates, hero fields, and scenes
        mvc.perform(put("/api/places/" + placeId)
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("name", "Danh thắng\tNgũ Hành Sơn Mới"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Danh thắng Ngũ Hành Sơn Mới"))
                .andExpect(jsonPath("$.landmarkCode").value(code1))
                .andExpect(jsonPath("$.province").value("Đà Nẵng"))
                .andExpect(jsonPath("$.latitude").value(16.0038))
                .andExpect(jsonPath("$.longitude").value(108.2631))
                .andExpect(jsonPath("$.localModelEnabled").value(true))
                .andExpect(jsonPath("$.imageAttribution").value("TravelAI Archive"))
                .andExpect(jsonPath("$.description").value("Quần thể núi đá vôi ven biển."))
                .andExpect(jsonPath("$.imageUrl").value("https://example.org/ngu-hanh-son.jpg"))
                .andExpect(jsonPath("$.heroOrder").value(4))
                .andExpect(jsonPath("$.heroTagline").value("Non nước hữu tình"))
                .andExpect(jsonPath("$.heroAccent").value("#2A9D8F"))
                .andExpect(jsonPath("$.scenes[0].label").value("Cổng chính"));

        // Out-of-range and duplicate-landmarkCode updates must reject with 400 and zero DB mutation
        List<Map<String, Object>> badPlaceUpdates = List.of(
                Map.of("name", "   "),
                Map.of("name", "\u0000"),
                Map.of("name", "P".repeat(201)),
                Map.of("name", "Should Not Persist", "province", "V".repeat(256)),
                Map.of("name", "Should Not Persist", "description", "D".repeat(5001)),
                Map.of("name", "Should Not Persist", "latitude", -90.5),
                Map.of("name", "Should Not Persist", "latitude", 90.5),
                Map.of("name", "Should Not Persist", "longitude", -180.5),
                Map.of("name", "Should Not Persist", "longitude", 180.5),
                Map.of("name", "Should Not Persist", "landmarkCode", "invalid space code"),
                Map.of("name", "Should Not Persist", "landmarkCode", code2),
                Map.of("name", "Should Not Persist", "heroTagline", "H".repeat(601)),
                Map.of("name", "Should Not Persist", "heroAccent", "not-a-hex")
        );
        for (Map<String, Object> badUpdate : badPlaceUpdates) {
            mvc.perform(put("/api/places/" + placeId)
                            .header("Authorization", adminBearer)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json.writeValueAsString(badUpdate)))
                    .andExpect(status().isBadRequest())
                    .andExpect(problemJson());
        }
        mvc.perform(put("/api/places/" + placeId)
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("null"))
                .andExpect(status().isBadRequest()).andExpect(problemJson());
        mvc.perform(post("/api/places")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("null"))
                .andExpect(status().isBadRequest()).andExpect(problemJson());

        Place reloaded = places.findById(placeId).orElseThrow();
        assertEquals("Danh thắng Ngũ Hành Sơn Mới", reloaded.getName());
        assertEquals(code1, reloaded.getLandmarkCode());
        assertEquals("Đà Nẵng", reloaded.getProvince());
        assertEquals(16.0038, reloaded.getLatitude());
        assertEquals(108.2631, reloaded.getLongitude());
        assertEquals("Quần thể núi đá vôi ven biển.", reloaded.getDescription());
        assertEquals("#2A9D8F", reloaded.getHeroAccent());

        // Missing place returns 404 on GET, PUT, and DELETE; deleting existing place removes row then returns 404
        mvc.perform(get("/api/places/999999999"))
                .andExpect(status().isNotFound()).andExpect(problemJson())
                .andExpect(jsonPath("$.message").value("Không tìm thấy địa danh."));
        mvc.perform(put("/api/places/999999999")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("name", "Ghost Place"))))
                .andExpect(status().isNotFound()).andExpect(problemJson());
        mvc.perform(delete("/api/places/999999999").header("Authorization", adminBearer))
                .andExpect(status().isNotFound()).andExpect(problemJson());

        mvc.perform(delete("/api/places/" + secondPlaceId).header("Authorization", adminBearer))
                .andExpect(status().isOk());
        assertTrue(places.findById(secondPlaceId).isEmpty());
        mvc.perform(delete("/api/places/" + secondPlaceId).header("Authorization", adminBearer))
                .andExpect(status().isNotFound()).andExpect(problemJson());
    }

    @Test
    void catalogWritesRemainAdminOnlyWithoutPersistenceChanges() throws Exception {
        Tour tour = tours.saveAndFlush(Tour.builder().name("Protected Tour").price(500_000.0).status("active").build());
        Hotel hotel = hotels.saveAndFlush(Hotel.builder().name("Protected Hotel").price(900_000.0).rooms(5).status("active").build());
        Place place = places.saveAndFlush(Place.builder().name("Protected Place").province("Huế").build());

        long tourCount = tours.count();
        long hotelCount = hotels.count();
        long placeCount = places.count();

        // Anonymous -> 401 Unauthorized
        mvc.perform(post("/api/tours").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"X\"}")).andExpect(status().isUnauthorized()).andExpect(problemJson());
        mvc.perform(put("/api/tours/" + tour.getId()).contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"X\"}")).andExpect(status().isUnauthorized()).andExpect(problemJson());
        mvc.perform(delete("/api/tours/" + tour.getId())).andExpect(status().isUnauthorized()).andExpect(problemJson());

        mvc.perform(post("/api/hotels").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"X\"}")).andExpect(status().isUnauthorized()).andExpect(problemJson());
        mvc.perform(put("/api/hotels/" + hotel.getId()).contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"X\"}")).andExpect(status().isUnauthorized()).andExpect(problemJson());
        mvc.perform(delete("/api/hotels/" + hotel.getId())).andExpect(status().isUnauthorized()).andExpect(problemJson());

        mvc.perform(post("/api/places").contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"X\"}")).andExpect(status().isUnauthorized()).andExpect(problemJson());
        mvc.perform(put("/api/places/" + place.getId()).contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"X\"}")).andExpect(status().isUnauthorized()).andExpect(problemJson());
        mvc.perform(delete("/api/places/" + place.getId())).andExpect(status().isUnauthorized()).andExpect(problemJson());

        // Non-admin USER -> 403 Forbidden
        mvc.perform(post("/api/tours").header("Authorization", travelerBearer).contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"X\"}")).andExpect(status().isForbidden()).andExpect(problemJson());
        mvc.perform(put("/api/tours/" + tour.getId()).header("Authorization", travelerBearer).contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"X\"}")).andExpect(status().isForbidden()).andExpect(problemJson());
        mvc.perform(delete("/api/tours/" + tour.getId()).header("Authorization", travelerBearer)).andExpect(status().isForbidden()).andExpect(problemJson());

        mvc.perform(post("/api/hotels").header("Authorization", travelerBearer).contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"X\"}")).andExpect(status().isForbidden()).andExpect(problemJson());
        mvc.perform(put("/api/hotels/" + hotel.getId()).header("Authorization", travelerBearer).contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"X\"}")).andExpect(status().isForbidden()).andExpect(problemJson());
        mvc.perform(delete("/api/hotels/" + hotel.getId()).header("Authorization", travelerBearer)).andExpect(status().isForbidden()).andExpect(problemJson());

        mvc.perform(post("/api/places").header("Authorization", travelerBearer).contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"X\"}")).andExpect(status().isForbidden()).andExpect(problemJson());
        mvc.perform(put("/api/places/" + place.getId()).header("Authorization", travelerBearer).contentType(MediaType.APPLICATION_JSON).content("{\"name\":\"X\"}")).andExpect(status().isForbidden()).andExpect(problemJson());
        mvc.perform(delete("/api/places/" + place.getId()).header("Authorization", travelerBearer)).andExpect(status().isForbidden()).andExpect(problemJson());

        assertEquals(tourCount, tours.count());
        assertEquals(hotelCount, hotels.count());
        assertEquals(placeCount, places.count());
        assertEquals("Protected Tour", tours.findById(tour.getId()).orElseThrow().getName());
        assertEquals("Protected Hotel", hotels.findById(hotel.getId()).orElseThrow().getName());
        assertEquals("Protected Place", places.findById(place.getId()).orElseThrow().getName());
    }

    @Test
    void catalogMutationsSerializeAgainstBookingTransactionBarrierAndPreserveDeleteGuards() throws Exception {
        Tour tour = tours.saveAndFlush(Tour.builder()
                .name("Barrier Tour")
                .price(600_000.0)
                .rating(4.5)
                .durationDays(2)
                .maxGuests(10)
                .status("active")
                .build());
        Hotel hotel = hotels.saveAndFlush(Hotel.builder()
                .name("Barrier Hotel")
                .price(1_000_000.0)
                .rating(4.6)
                .rooms(6)
                .status("active")
                .build());
        Place place = places.saveAndFlush(Place.builder()
                .name("Barrier Place " + UUID.randomUUID())
                .province("Unlinked Province " + UUID.randomUUID())
                .build());

        jdbc.update("insert into booking_barrier(id) values (1) on conflict do nothing");

        TransactionTemplate requiresNew = new TransactionTemplate(txManager);
        requiresNew.setPropagationBehavior(TransactionDefinition.PROPAGATION_REQUIRES_NEW);

        ExecutorService pool = Executors.newFixedThreadPool(4);
        try {
            CountDownLatch barrierHeld = new CountDownLatch(1);
            CountDownLatch releaseBarrier = new CountDownLatch(1);

            Future<?> holder = pool.submit(() -> requiresNew.executeWithoutResult(status -> {
                jdbc.queryForObject("select id from booking_barrier where id = 1 for update", Integer.class);
                barrierHeld.countDown();
                try {
                    assertTrue(releaseBarrier.await(10, TimeUnit.SECONDS));
                } catch (InterruptedException e) {
                    Thread.currentThread().interrupt();
                    throw new IllegalStateException(e);
                }
            }));

            assertTrue(barrierHeld.await(5, TimeUnit.SECONDS), "Barrier holder must acquire row lock");

            Future<Integer> tourUpdateFuture = pool.submit(() -> mvc.perform(put("/api/tours/" + tour.getId())
                            .header("Authorization", adminBearer)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json.writeValueAsString(Map.of("price", 750_000.0))))
                    .andReturn().getResponse().getStatus());

            Future<Integer> hotelUpdateFuture = pool.submit(() -> mvc.perform(put("/api/hotels/" + hotel.getId())
                            .header("Authorization", adminBearer)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json.writeValueAsString(Map.of("price", 1_350_000.0))))
                    .andReturn().getResponse().getStatus());

            Future<Integer> placeDeleteFuture = pool.submit(() -> mvc.perform(delete("/api/places/" + place.getId())
                            .header("Authorization", adminBearer))
                    .andReturn().getResponse().getStatus());

            // All catalog mutations must wait while the booking barrier transaction holds row id=1
            assertThrows(TimeoutException.class, () -> tourUpdateFuture.get(250, TimeUnit.MILLISECONDS));
            assertThrows(TimeoutException.class, () -> hotelUpdateFuture.get(150, TimeUnit.MILLISECONDS));
            assertThrows(TimeoutException.class, () -> placeDeleteFuture.get(150, TimeUnit.MILLISECONDS));

            releaseBarrier.countDown();
            holder.get(5, TimeUnit.SECONDS);

            assertEquals(200, tourUpdateFuture.get(5, TimeUnit.SECONDS));
            assertEquals(200, hotelUpdateFuture.get(5, TimeUnit.SECONDS));
            assertEquals(200, placeDeleteFuture.get(5, TimeUnit.SECONDS));
            assertEquals(750_000.0, tours.findById(tour.getId()).orElseThrow().getPrice());
            assertEquals(1_350_000.0, hotels.findById(hotel.getId()).orElseThrow().getPrice());
            assertTrue(places.findById(place.getId()).isEmpty());
        } finally {
            pool.shutdownNow();
        }

        // Canonical reservation reference still blocks deletion with 409 Conflict Problem Details
        String offeringId = "offer-guard-" + UUID.randomUUID();
        jdbc.update("insert into booking_offerings(id, legacy_id, kind, version, active, definition) values (?,?,?,?,?,?)",
                offeringId, tour.getId(), "TOUR", "v1", true, "{}");
        jdbc.update("insert into booking_reservations(id, owner_id, offering_id, status, original_amount, total_paid, revision, created_at, itinerary) values (?,?,?,?,?,?,?,now(),?)",
                "res-guard-" + UUID.randomUUID(), adminId, offeringId, "CONFIRMED", 750_000L, 750_000L, 1, "{}");

        mvc.perform(delete("/api/tours/" + tour.getId()).header("Authorization", adminBearer))
                .andExpect(status().isConflict())
                .andExpect(problemJson());
        assertTrue(tours.existsById(tour.getId()));
    }
}
