package com.travelai.backend.catalog;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.travelai.backend.entity.User;
import com.travelai.backend.repository.UserRepository;
import com.travelai.backend.security.SessionService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;

import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.put;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class PlaceControllerHeroIntegrationTest {
    @Autowired MockMvc mvc;
    @Autowired UserRepository users;
    @Autowired SessionService sessions;
    @Autowired ObjectMapper json;
    String admin;

    @BeforeEach
    void setupAdmin() {
        User user = new User();
        user.setEmail(UUID.randomUUID() + "@example.test");
        user.setRole("ADMIN");
        user.setStatus("active");
        user.setPassword("synthetic-fixture");
        user = users.saveAndFlush(user);
        admin = "Bearer " + sessions.login(user.getEmail(), "synthetic-fixture").get("token");
    }

    @Test
    void putPreservesStoredHeroFieldsWhenOmitted() throws Exception {
        String createBody = """
                {
                  "name": "Synthetic Hero Place %s",
                  "province": "Đà Nẵng",
                  "description": "Initial description",
                  "imageUrl": "/images/hero-journey/HoiAn/mainHoiAn.jpg",
                  "heroOrder": 2,
                  "heroTagline": "Phố cổ bên sông Hoài",
                  "heroAccent": "#F2B863"
                }
                """.formatted(UUID.randomUUID());
        String created = mvc.perform(post("/api/places")
                        .header("Authorization", admin)
                        .contentType("application/json")
                        .content(createBody))
                .andExpect(status().isOk())
                .andReturn()
                .getResponse()
                .getContentAsString();
        long id = json.readTree(created).get("id").asLong();

        mvc.perform(put("/api/places/" + id)
                        .header("Authorization", admin)
                        .contentType("application/json")
                        .content("{\"name\":\"Updated Hero Place\",\"description\":\"Updated\",\"imageUrl\":\"/images/landmarks/cau_rong.jpg\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.heroOrder").value(2))
                .andExpect(jsonPath("$.heroTagline").value("Phố cổ bên sông Hoài"))
                .andExpect(jsonPath("$.heroAccent").value("#F2B863"));
    }
}
