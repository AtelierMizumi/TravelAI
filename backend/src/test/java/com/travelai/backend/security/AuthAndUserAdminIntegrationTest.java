package com.travelai.backend.security;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import com.travelai.backend.entity.User;
import com.travelai.backend.repository.UserRepository;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.ResultMatcher;

import java.sql.Timestamp;
import java.time.Clock;
import java.time.Instant;
import java.time.ZoneId;
import java.time.ZoneOffset;
import java.util.Base64;
import java.util.HashMap;
import java.util.List;
import java.util.Map;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
@Import(AuthAndUserAdminIntegrationTest.ClockConfig.class)
class AuthAndUserAdminIntegrationTest {

    private static final String VALID_TINY_JPEG = "data:image/jpeg;base64,"
            + Base64.getEncoder().encodeToString(new byte[]{(byte) 0xFF, (byte) 0xD8, (byte) 0xFF, (byte) 0xD9});

    static class MutableClock extends Clock {
        volatile Instant now = Instant.parse("2026-06-15T12:00:00Z");

        @Override
        public ZoneId getZone() {
            return ZoneOffset.UTC;
        }

        @Override
        public Clock withZone(ZoneId zone) {
            return Clock.fixed(now, zone);
        }

        @Override
        public Instant instant() {
            return now;
        }
    }

    @TestConfiguration
    static class ClockConfig {
        @Bean
        @Primary
        MutableClock auditTestClock() {
            return new MutableClock();
        }
    }

    @Autowired MockMvc mvc;
    @Autowired UserRepository users;
    @Autowired SessionService sessions;
    @Autowired JdbcTemplate jdbc;
    @Autowired ObjectMapper json;
    @Autowired MutableClock clock;

    long adminId;
    String adminEmail;
    String adminBearer;

    private static ResultMatcher problemJson() {
        return content().contentTypeCompatibleWith(MediaType.APPLICATION_PROBLEM_JSON);
    }

    @BeforeEach
    void setUp() {
        clock.now = Instant.parse("2026-06-15T12:00:00Z");
        adminEmail = "admin-" + UUID.randomUUID() + "@travelai.test";
        User admin = User.builder()
                .name("Admin Guard")
                .email(adminEmail)
                .password(PasswordHashes.encode("AdminPass#12345"))
                .role("ADMIN")
                .build();
        admin = users.saveAndFlush(admin);
        adminId = admin.getId();
        adminBearer = "Bearer " + sessions.login(admin.getEmail(), "AdminPass#12345").get("token");
    }

    private User createMember(String name, String rawPassword, String bio, String avatar) {
        return users.saveAndFlush(User.builder()
                .name(name)
                .email("member-" + UUID.randomUUID() + "@travelai.test")
                .password(PasswordHashes.encode(rawPassword))
                .bio(bio)
                .avatar(avatar)
                .build());
    }

    @Test
    void userBuilderPreservesDefaultRoleAndStatus() {
        User built = User.builder().email("builder@travelai.test").build();
        assertEquals("USER", built.getRole());
        assertEquals("active", built.getStatus());
    }

    @Test
    void registrationNormalizesEmailSanitizesNameAndRejectsInvalidPayloadsWithoutPersistence() throws Exception {
        long countBefore = users.count();

        mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("null"))
                .andExpect(status().isBadRequest())
                .andExpect(problemJson());

        for (String badEmail : List.of("", "@", "localonly@", "@domain.test", "missing-dot@domain", "has space@travelai.test")) {
            mvc.perform(post("/api/auth/register")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json.writeValueAsString(Map.of(
                                    "name", "Valid Traveler",
                                    "email", badEmail,
                                    "password", "StrongPass#123"
                            ))))
                    .andExpect(status().isBadRequest())
                    .andExpect(problemJson());
        }

        for (String badName : List.of("   ", "\n\t\r", "N".repeat(121))) {
            mvc.perform(post("/api/auth/register")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json.writeValueAsString(Map.of(
                                    "name", badName,
                                    "email", "valid-" + UUID.randomUUID() + "@travelai.test",
                                    "password", "StrongPass#123"
                            ))))
                    .andExpect(status().isBadRequest())
                    .andExpect(problemJson());
        }

        mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "name", "Short Pass",
                                "email", "short-" + UUID.randomUUID() + "@travelai.test",
                                "password", "1234567"
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(problemJson());

        assertEquals(countBefore, users.count(), "Rejected registrations must not persist any row");

        String uniquePart = UUID.randomUUID().toString();
        String rawEmail = "  New.Traveler-" + uniquePart + "@TravelAI.Test  ";
        String expectedEmail = "new.traveler-" + uniquePart + "@travelai.test";

        String regBody = mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "name", "  Minh\n\tKhôi  ",
                                "email", rawEmail,
                                "password", "StrongPass#123"
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.email").value(expectedEmail))
                .andExpect(jsonPath("$.user.name").value("Minh Khôi"))
                .andExpect(jsonPath("$.user.role").value("USER"))
                .andExpect(jsonPath("$.user.status").value("active"))
                .andReturn().getResponse().getContentAsString();

        String regToken = json.readTree(regBody).get("token").asText();
        assertNotNull(regToken);
        User persisted = users.findByEmail(expectedEmail).orElseThrow();
        assertEquals("Minh Khôi", persisted.getName());
        assertTrue(persisted.getPassword().startsWith("pbkdf2$"));

        mvc.perform(post("/api/auth/register")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "name", "Duplicate Case",
                                "email", expectedEmail.toUpperCase(),
                                "password", "StrongPass#123"
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(problemJson());

        assertEquals(countBefore + 1, users.count());
    }

    @Test
    void profileUpdateEnforcesBoundsPreservesOmittedFieldsAndPreventsPartialWrite() throws Exception {
        User member = createMember("Initial Name", "MemberPass#12345", "Existing bio", VALID_TINY_JPEG);
        String memberBearer = "Bearer " + sessions.login(member.getEmail(), "MemberPass#12345").get("token");

        mvc.perform(put("/api/auth/profile/" + member.getId())
                        .header("Authorization", memberBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("null"))
                .andExpect(status().isBadRequest())
                .andExpect(problemJson());

        mvc.perform(put("/api/auth/profile/" + member.getId())
                        .header("Authorization", memberBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("name", "   "))))
                .andExpect(status().isBadRequest())
                .andExpect(problemJson());

        mvc.perform(put("/api/auth/profile/" + member.getId())
                        .header("Authorization", memberBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("name", "X".repeat(121)))))
                .andExpect(status().isBadRequest())
                .andExpect(problemJson())
                // The app shows `message` to the traveler as is.
                .andExpect(jsonPath("$.message").value("Tên hiển thị phải từ 1 đến 120 ký tự."));

        // Valid name paired with oversized bio or malformed JPEG avatar must not partially mutate DB state.
        mvc.perform(put("/api/auth/profile/" + member.getId())
                        .header("Authorization", memberBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "name", "Should Not Persist",
                                "bio", "B".repeat(1001)
                        ))))
                .andExpect(status().isBadRequest())
                .andExpect(problemJson());

        for (String badAvatar : List.of(
                "data:image/png;base64,iVBORw0KGgo=",
                "data:image/jpeg;base64,AAAA",
                "data:image/jpeg;base64,%%%not-base64%%%"
        )) {
            mvc.perform(put("/api/auth/profile/" + member.getId())
                            .header("Authorization", memberBearer)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json.writeValueAsString(Map.of(
                                    "name", "Should Not Persist",
                                    "bio", "Should Not Persist Bio",
                                    "avatar", badAvatar
                            ))))
                    .andExpect(status().isBadRequest())
                    .andExpect(problemJson());
        }

        User unchanged = users.findById(member.getId()).orElseThrow();
        assertEquals("Initial Name", unchanged.getName());
        assertEquals("Existing bio", unchanged.getBio());
        assertEquals(VALID_TINY_JPEG, unchanged.getAvatar());

        mvc.perform(put("/api/auth/profile/" + member.getId())
                        .header("Authorization", memberBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("name", "Updated\tName"))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.user.name").value("Updated Name"))
                .andExpect(jsonPath("$.user.bio").value("Existing bio"))
                .andExpect(jsonPath("$.user.avatar").value(VALID_TINY_JPEG));

        User updated = users.findById(member.getId()).orElseThrow();
        assertEquals("Updated Name", updated.getName());
        assertEquals("Existing bio", updated.getBio());
        assertEquals(VALID_TINY_JPEG, updated.getAvatar());
    }

    @Test
    void unauthorizedAndWrongOwnerCallersCannotReadOrMutateAccountsOrAdminEndpoints() throws Exception {
        User caller = createMember("Caller A", "CallerPass#12345", "Bio A", "");
        User victim = createMember("Victim Original", "VictimPass#12345", "Victim Bio", "");
        String callerBearer = "Bearer " + sessions.login(caller.getEmail(), "CallerPass#12345").get("token");

        // Unauthenticated requests -> 401 Unauthorized
        mvc.perform(get("/api/auth/me")).andExpect(status().isUnauthorized()).andExpect(problemJson());
        mvc.perform(put("/api/auth/profile/" + victim.getId())
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("name", "Hijacked"))))
                .andExpect(status().isUnauthorized()).andExpect(problemJson());
        mvc.perform(get("/api/users")).andExpect(status().isUnauthorized()).andExpect(problemJson());
        mvc.perform(post("/api/users")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("email", "x@y.test", "password", "Pass#12345"))))
                .andExpect(status().isUnauthorized()).andExpect(problemJson());
        mvc.perform(delete("/api/users/" + victim.getId())).andExpect(status().isUnauthorized()).andExpect(problemJson());
        mvc.perform(get("/api/admin/stats")).andExpect(status().isUnauthorized()).andExpect(problemJson());
        mvc.perform(get("/api/admin/analytics")).andExpect(status().isUnauthorized()).andExpect(problemJson());
        mvc.perform(get("/api/admin/users")).andExpect(status().isUnauthorized()).andExpect(problemJson());
        mvc.perform(get("/api/admin/catalog/tours")).andExpect(status().isUnauthorized()).andExpect(problemJson());
        mvc.perform(get("/api/admin/catalog/hotels")).andExpect(status().isUnauthorized()).andExpect(problemJson());
        mvc.perform(get("/api/admin/system-settings")).andExpect(status().isUnauthorized()).andExpect(problemJson());
        mvc.perform(put("/api/system-settings").contentType(MediaType.APPLICATION_JSON).content("{}"))
                .andExpect(status().isUnauthorized()).andExpect(problemJson());

        // Non-owner USER attempting to mutate another traveler's profile or password -> 403 Forbidden
        mvc.perform(put("/api/auth/profile/" + victim.getId())
                        .header("Authorization", callerBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("name", "Hijacked"))))
                .andExpect(status().isForbidden()).andExpect(problemJson());

        mvc.perform(put("/api/auth/change-password/" + victim.getId())
                        .header("Authorization", callerBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "oldPassword", "VictimPass#12345",
                                "newPassword", "Hijacked#12345",
                                "confirmPassword", "Hijacked#12345"
                        ))))
                .andExpect(status().isForbidden()).andExpect(problemJson());

        // Non-admin USER attempting user-admin and system-admin operations -> 403 Forbidden
        mvc.perform(get("/api/users").header("Authorization", callerBearer))
                .andExpect(status().isForbidden()).andExpect(problemJson());
        mvc.perform(post("/api/users")
                        .header("Authorization", callerBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "name", "Rogue Admin",
                                "email", "rogue-" + UUID.randomUUID() + "@travelai.test",
                                "password", "RoguePass#123",
                                "role", "ADMIN"
                        ))))
                .andExpect(status().isForbidden()).andExpect(problemJson());
        mvc.perform(put("/api/users/" + victim.getId())
                        .header("Authorization", callerBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("role", "ADMIN", "status", "blocked"))))
                .andExpect(status().isForbidden()).andExpect(problemJson());
        mvc.perform(put("/api/users/" + victim.getId() + "/toggle-status").header("Authorization", callerBearer))
                .andExpect(status().isForbidden()).andExpect(problemJson());
        mvc.perform(put("/api/users/" + caller.getId() + "/make-admin").header("Authorization", callerBearer))
                .andExpect(status().isForbidden()).andExpect(problemJson());
        mvc.perform(put("/api/users/" + adminId + "/remove-admin").header("Authorization", callerBearer))
                .andExpect(status().isForbidden()).andExpect(problemJson());
        mvc.perform(delete("/api/users/" + victim.getId()).header("Authorization", callerBearer))
                .andExpect(status().isForbidden()).andExpect(problemJson());
        mvc.perform(get("/api/admin/stats").header("Authorization", callerBearer))
                .andExpect(status().isForbidden()).andExpect(problemJson());
        mvc.perform(get("/api/admin/catalog/tours").header("Authorization", callerBearer))
                .andExpect(status().isForbidden()).andExpect(problemJson());
        mvc.perform(get("/api/admin/catalog/hotels").header("Authorization", callerBearer))
                .andExpect(status().isForbidden()).andExpect(problemJson());
        mvc.perform(get("/api/admin/system-settings").header("Authorization", callerBearer))
                .andExpect(status().isForbidden()).andExpect(problemJson());

        // Verify victim and caller state remained completely untouched in PostgreSQL
        User reloadedVictim = users.findById(victim.getId()).orElseThrow();
        assertEquals("Victim Original", reloadedVictim.getName());
        assertEquals("Victim Bio", reloadedVictim.getBio());
        assertEquals("USER", reloadedVictim.getRole());
        assertEquals("active", reloadedVictim.getStatus());
        assertNotNull(sessions.login(victim.getEmail(), "VictimPass#12345").get("token"));
        assertEquals("USER", users.findById(caller.getId()).orElseThrow().getRole());
    }

    @Test
    void adminCannotSelfLockoutAcrossAllEndpointsAndAdminCrudEnforcesNormalizationAndBounds() throws Exception {
        mvc.perform(put("/api/users/" + adminId + "/toggle-status").header("Authorization", adminBearer))
                .andExpect(status().isBadRequest()).andExpect(problemJson());
        mvc.perform(put("/api/users/" + adminId + "/remove-admin").header("Authorization", adminBearer))
                .andExpect(status().isBadRequest()).andExpect(problemJson());
        mvc.perform(delete("/api/users/" + adminId).header("Authorization", adminBearer))
                .andExpect(status().isBadRequest()).andExpect(problemJson());
        mvc.perform(put("/api/users/" + adminId)
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("role", "USER", "status", "active"))))
                .andExpect(status().isBadRequest()).andExpect(problemJson());
        mvc.perform(put("/api/users/" + adminId)
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of("role", "ADMIN", "status", "blocked"))))
                .andExpect(status().isBadRequest()).andExpect(problemJson());

        // Admin harmless self-profile update via /api/users/{adminId} succeeds without revoking own session
        mvc.perform(put("/api/users/" + adminId)
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "name", "Admin Guard Updated",
                                "role", "ADMIN",
                                "status", "active",
                                "password", ""
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Admin Guard Updated"));
        mvc.perform(get("/api/auth/me").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ADMIN"));

        // Invalid admin create payloads must be rejected without DB writes
        long beforeCreateCount = users.count();
        List<Map<String, Object>> badCreatePayloads = List.of(
                Map.of("name", "Valid", "email", "invalid-email", "password", "TravelerPass#123"),
                Map.of("name", "Valid", "email", "badrole-" + UUID.randomUUID() + "@travelai.test", "password", "TravelerPass#123", "role", "SUPERADMIN"),
                Map.of("name", "Valid", "email", "badstatus-" + UUID.randomUUID() + "@travelai.test", "password", "TravelerPass#123", "status", "archived"),
                Map.of("name", "   ", "email", "blankname-" + UUID.randomUUID() + "@travelai.test", "password", "TravelerPass#123"),
                Map.of("name", "Valid", "email", "longbio-" + UUID.randomUUID() + "@travelai.test", "password", "TravelerPass#123", "bio", "B".repeat(1001)),
                Map.of("name", "Valid", "email", "shortpw-" + UUID.randomUUID() + "@travelai.test", "password", "short")
        );
        for (Map<String, Object> badPayload : badCreatePayloads) {
            mvc.perform(post("/api/users")
                            .header("Authorization", adminBearer)
                            .contentType(MediaType.APPLICATION_JSON)
                            .content(json.writeValueAsString(badPayload)))
                    .andExpect(status().isBadRequest())
                    .andExpect(problemJson());
        }
        assertEquals(beforeCreateCount, users.count());

        // Valid admin create normalizes email/role/status and strips control chars in name
        String unique = UUID.randomUUID().toString();
        String mixedEmail = "  MixedCase-" + unique + "@TravelAI.Test  ";
        String expectedEmail = "mixedcase-" + unique + "@travelai.test";
        String createdBody = mvc.perform(post("/api/users")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "name", "  Managed\nTraveler  ",
                                "email", mixedEmail,
                                "password", "TravelerPass#123",
                                "role", " user ",
                                "status", " ACTIVE "
                        ))))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.email").value(expectedEmail))
                .andExpect(jsonPath("$.name").value("Managed Traveler"))
                .andExpect(jsonPath("$.role").value("USER"))
                .andExpect(jsonPath("$.status").value("active"))
                .andReturn().getResponse().getContentAsString();
        long targetId = json.readTree(createdBody).get("id").asLong();

        // Invalid admin update must not partially mutate stored fields
        Map<String, Object> badUpdate = new HashMap<>();
        badUpdate.put("name", "Should Not Save");
        badUpdate.put("bio", "Z".repeat(1001));
        mvc.perform(put("/api/users/" + targetId)
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(badUpdate)))
                .andExpect(status().isBadRequest())
                .andExpect(problemJson());

        User persistedTarget = users.findById(targetId).orElseThrow();
        assertEquals("Managed Traveler", persistedTarget.getName());
        assertEquals("", persistedTarget.getBio());
    }

    @Test
    void roleStatusPasswordAndDeletionMutationsInvalidateAffectedSessionsImmediately() throws Exception {
        User target = createMember("Session Target", "InitialPass#123", "Bio", "");
        long targetId = target.getId();

        // 1. toggle-status -> blocked revokes live session and blocks re-login
        String tokenBeforeBlock = "Bearer " + sessions.login(target.getEmail(), "InitialPass#123").get("token");
        mvc.perform(get("/api/auth/me").header("Authorization", tokenBeforeBlock)).andExpect(status().isOk());

        mvc.perform(put("/api/users/" + targetId + "/toggle-status").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("blocked"));
        mvc.perform(get("/api/auth/me").header("Authorization", tokenBeforeBlock))
                .andExpect(status().isUnauthorized()).andExpect(problemJson());
        mvc.perform(post("/api/auth/login")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "email", target.getEmail(),
                                "password", "InitialPass#123"
                        ))))
                .andExpect(status().isUnauthorized()).andExpect(problemJson());

        // Toggle back to active -> can sign in again
        mvc.perform(put("/api/users/" + targetId + "/toggle-status").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("active"));

        // 2. make-admin -> revokes prior USER session; new login gains ADMIN access
        String tokenBeforePromote = "Bearer " + sessions.login(target.getEmail(), "InitialPass#123").get("token");
        mvc.perform(get("/api/auth/me").header("Authorization", tokenBeforePromote)).andExpect(status().isOk());

        mvc.perform(put("/api/users/" + targetId + "/make-admin").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("ADMIN"));
        mvc.perform(get("/api/auth/me").header("Authorization", tokenBeforePromote))
                .andExpect(status().isUnauthorized()).andExpect(problemJson());

        String promotedAdminToken = "Bearer " + sessions.login(target.getEmail(), "InitialPass#123").get("token");
        mvc.perform(get("/api/admin/stats").header("Authorization", promotedAdminToken))
                .andExpect(status().isOk());

        // 3. remove-admin (by another admin) -> revokes ADMIN session immediately
        mvc.perform(put("/api/users/" + targetId + "/remove-admin").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.role").value("USER"));
        mvc.perform(get("/api/auth/me").header("Authorization", promotedAdminToken))
                .andExpect(status().isUnauthorized()).andExpect(problemJson());

        // 4. PUT /api/users/{id}: non-sensitive metadata edit keeps session alive; password/role/status edit revokes it
        String activeSession = "Bearer " + sessions.login(target.getEmail(), "InitialPass#123").get("token");
        mvc.perform(put("/api/users/" + targetId)
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "name", "Renamed Without Revoke",
                                "role", "USER",
                                "status", "active",
                                "password", ""
                        ))))
                .andExpect(status().isOk());
        mvc.perform(get("/api/auth/me").header("Authorization", activeSession))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.name").value("Renamed Without Revoke"));

        mvc.perform(put("/api/users/" + targetId)
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "password", "AdminResetPass#456"
                        ))))
                .andExpect(status().isOk());
        mvc.perform(get("/api/auth/me").header("Authorization", activeSession))
                .andExpect(status().isUnauthorized()).andExpect(problemJson());

        // 5. Self change-password revokes existing session and enforces new credentials
        String afterAdminResetToken = "Bearer " + sessions.login(target.getEmail(), "AdminResetPass#456").get("token");
        mvc.perform(put("/api/auth/change-password/" + targetId)
                        .header("Authorization", afterAdminResetToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "oldPassword", "WrongOld#123",
                                "newPassword", "SelfChanged#789",
                                "confirmPassword", "SelfChanged#789"
                        ))))
                .andExpect(status().isBadRequest()).andExpect(problemJson());
        mvc.perform(get("/api/auth/me").header("Authorization", afterAdminResetToken))
                .andExpect(status().isOk());

        mvc.perform(put("/api/auth/change-password/" + targetId)
                        .header("Authorization", afterAdminResetToken)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content(json.writeValueAsString(Map.of(
                                "oldPassword", "AdminResetPass#456",
                                "newPassword", "SelfChanged#789",
                                "confirmPassword", "SelfChanged#789"
                        ))))
                .andExpect(status().isOk());
        mvc.perform(get("/api/auth/me").header("Authorization", afterAdminResetToken))
                .andExpect(status().isUnauthorized()).andExpect(problemJson());

        // 6. Account deletion revokes active session and deletes persisted row
        String beforeDeleteToken = "Bearer " + sessions.login(target.getEmail(), "SelfChanged#789").get("token");
        mvc.perform(delete("/api/users/" + targetId).header("Authorization", adminBearer))
                .andExpect(status().isOk());
        mvc.perform(get("/api/auth/me").header("Authorization", beforeDeleteToken))
                .andExpect(status().isUnauthorized()).andExpect(problemJson());
        assertTrue(users.findById(targetId).isEmpty());
    }

    @Test
    void adminStatsAndAnalyticsFollowInjectedClockAndEnforceExplicitSettingsAuth() throws Exception {
        String baselineStatsBody = mvc.perform(get("/api/admin/stats").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andReturn().getResponse().getContentAsString();
        JsonNode baselineStats = json.readTree(baselineStatsBody);
        long baseSubs = baselineStats.get("activeSubscribers").asLong();
        long baseAds = baselineStats.get("activeCampaigns").asLong();

        User subscriber = createMember("Clock Subscriber", "ClockPass#12345", "", "");
        Instant startAt = Instant.parse("2026-06-15T10:00:00Z");
        Instant expireAt = Instant.parse("2026-06-15T18:00:00Z");

        jdbc.update(
                "insert into user_subscriptions (id, user_id, plan_code, plan_name, discount_percent, waive_first_reschedule_fee, unlimited_ai, badge, status, paid_amount, starts_at, expires_at, created_at) values (?,?,?,?,?,?,?,?,?,?,?,?,?)",
                "sub-" + UUID.randomUUID(), subscriber.getId(), "VIP_MONTHLY", "VIP Monthly", 10, true, false, "VIP",
                "ACTIVE", 199_000L, Timestamp.from(startAt), Timestamp.from(expireAt), Timestamp.from(startAt)
        );
        jdbc.update(
                "insert into ad_campaigns (id, owner_id, package_code, package_name, placement, target_kind, target_id, headline, duration_days, status, paid_amount, impressions, clicks, starts_at, ends_at, created_at) values (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
                "ad-" + UUID.randomUUID(), subscriber.getId(), "HOME_SPOTLIGHT", "Home Spotlight", "HOME", "TOUR", 1L,
                "Clock-bound Spotlight", 1, "ACTIVE", 500_000L, 0L, 0L,
                Timestamp.from(startAt), Timestamp.from(expireAt), Timestamp.from(startAt)
        );

        // At 2026-06-15T12:00:00Z (well before wall-clock December 2026), injected Clock sees both as active
        mvc.perform(get("/api/admin/stats").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activeSubscribers").value(baseSubs + 1))
                .andExpect(jsonPath("$.activeCampaigns").value(baseAds + 1));

        mvc.perform(get("/api/admin/analytics").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stats.from").value("2025-06-16"))
                .andExpect(jsonPath("$.stats.to").value("2026-06-15"));

        // Advance injected Clock +20h to 2026-06-16T08:00:00Z (past 18:00Z expiry, within 24h session idle window)
        clock.now = Instant.parse("2026-06-16T08:00:00Z");
        mvc.perform(get("/api/admin/stats").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.activeSubscribers").value(baseSubs))
                .andExpect(jsonPath("$.activeCampaigns").value(baseAds));

        mvc.perform(get("/api/admin/analytics").header("Authorization", adminBearer))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.stats.from").value("2025-06-17"))
                .andExpect(jsonPath("$.stats.to").value("2026-06-16"));

        // Explicit settings authorization & null-body validation
        mvc.perform(get("/api/admin/system-settings").header("Authorization", adminBearer))
                .andExpect(status().isOk());
        mvc.perform(put("/api/system-settings")
                        .header("Authorization", adminBearer)
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("null"))
                .andExpect(status().isBadRequest())
                .andExpect(problemJson());
    }
}
