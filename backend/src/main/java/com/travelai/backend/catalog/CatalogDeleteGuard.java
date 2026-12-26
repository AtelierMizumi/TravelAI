package com.travelai.backend.catalog;

import com.travelai.backend.entity.Hotel;
import com.travelai.backend.entity.Place;
import com.travelai.backend.entity.Tour;
import com.travelai.backend.repository.HotelBookingRepository;
import com.travelai.backend.repository.HotelRepository;
import com.travelai.backend.repository.TourBookingRepository;
import com.travelai.backend.repository.TourRepository;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.stereotype.Component;

/** Decides whether a catalog item still carries bookings or active links and therefore must not be deleted. */
@Component
public class CatalogDeleteGuard {
    public static final String MESSAGE =
            "Dịch vụ đã có đặt chỗ nên không thể xóa; hãy chuyển sang trạng thái ngừng hoạt động.";
    public static final String PLACE_MESSAGE =
            "Địa danh đang liên kết với tour hoặc khách sạn nên không thể xóa.";

    private final JdbcTemplate jdbc;
    private final TourBookingRepository tourBookings;
    private final HotelBookingRepository hotelBookings;
    private final TourRepository tours;
    private final HotelRepository hotels;
    private final LandmarkCatalog catalog;

    public CatalogDeleteGuard(
            JdbcTemplate jdbc,
            TourBookingRepository tourBookings,
            HotelBookingRepository hotelBookings,
            TourRepository tours,
            HotelRepository hotels,
            LandmarkCatalog catalog
    ) {
        this.jdbc = jdbc;
        this.tourBookings = tourBookings;
        this.hotelBookings = hotelBookings;
        this.tours = tours;
        this.hotels = hotels;
        this.catalog = catalog;
    }

    public boolean inUse(Tour tour) {
        return reserved("TOUR", tour.getId()) || tourBookings.existsByTourName(tour.getName());
    }

    public boolean inUse(Hotel hotel) {
        return reserved("HOTEL", hotel.getId()) || hotelBookings.existsByHotelName(hotel.getName());
    }

    private static String effectiveRegionInput(String province, String location) {
        return (province != null && !province.isBlank()) ? province : location;
    }

    public boolean inUse(Place place) {
        String region = catalog.province(place.getProvince());
        String placeName = LandmarkCatalog.normalize(place.getName());
        for (Tour tour : tours.findAll()) {
            String tourRegion = catalog.province(effectiveRegionInput(tour.getProvince(), tour.getLocation()));
            boolean linked = (region != null && region.equals(tourRegion))
                    || (!placeName.isEmpty() && placeName.equals(LandmarkCatalog.normalize(tour.getLocation())));
            if (linked && ("active".equalsIgnoreCase(tour.getStatus()) || inUse(tour))) {
                return true;
            }
        }
        for (Hotel hotel : hotels.findAll()) {
            String hotelRegion = catalog.province(effectiveRegionInput(hotel.getProvince(), hotel.getLocation()));
            boolean linked = (region != null && region.equals(hotelRegion))
                    || (!placeName.isEmpty() && placeName.equals(LandmarkCatalog.normalize(hotel.getLocation())));
            if (linked && ("active".equalsIgnoreCase(hotel.getStatus()) || inUse(hotel))) {
                return true;
            }
        }
        return false;
    }

    private boolean reserved(String kind, Long catalogId) {
        Boolean found = jdbc.queryForObject(
                "select count(*) > 0 from booking_reservations r join booking_offerings o on o.id = r.offering_id "
                        + "where o.kind = ? and o.legacy_id = ?", Boolean.class, kind, catalogId);
        return Boolean.TRUE.equals(found);
    }
}
