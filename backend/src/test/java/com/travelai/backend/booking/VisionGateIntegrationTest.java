package com.travelai.backend.booking;

import com.sun.net.httpserver.HttpServer;
import com.travelai.backend.entity.User;
import com.travelai.backend.repository.UserRepository;
import com.travelai.backend.security.SessionService;
import org.junit.jupiter.api.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.mock.web.MockMultipartFile;
import org.springframework.test.context.ActiveProfiles;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import java.net.InetSocketAddress;
import java.util.*;
import java.util.concurrent.*;
import java.util.concurrent.atomic.AtomicInteger;
import static org.junit.jupiter.api.Assertions.*;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.*;

@SpringBootTest
@AutoConfigureMockMvc
@ActiveProfiles("test")
class VisionGateIntegrationTest {
    static final AtomicInteger calls = new AtomicInteger();
    static volatile int providerStatus = 200;
    static volatile int delayMs;
    static HttpServer provider;
    static final AtomicInteger chatCalls = new AtomicInteger();
    static volatile CountDownLatch chatEntered = new CountDownLatch(1), chatRelease = new CountDownLatch(1);
    static {
        try {
            provider = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
            provider.setExecutor(Executors.newCachedThreadPool(r -> { var t = new Thread(r); t.setDaemon(true); return t; }));
            provider.createContext("/detect", exchange -> {
                calls.incrementAndGet();
                if (!"synthetic-internal-only".equals(exchange.getRequestHeaders().getFirst("X-TravelAI-Internal"))) {
                    exchange.sendResponseHeaders(403, -1); exchange.close(); return;
                }
                try { Thread.sleep(delayMs); } catch (InterruptedException e) { Thread.currentThread().interrupt(); }
                exchange.getRequestBody().readAllBytes();
                byte[] data = "{\"success\":false,\"description\":\"synthetic unknown\"}".getBytes(java.nio.charset.StandardCharsets.UTF_8);
                try { exchange.sendResponseHeaders(providerStatus, data.length); exchange.getResponseBody().write(data); }
                finally { exchange.close(); }
            });
            provider.createContext("/v1beta/models/", exchange -> {
                chatCalls.incrementAndGet(); chatEntered.countDown();
                try { chatRelease.await(5,TimeUnit.SECONDS); } catch(InterruptedException e) { Thread.currentThread().interrupt(); }
                byte[] body="{\"candidates\":[{\"content\":{\"parts\":[{\"text\":\"Synthetic answer\"}]}}]}".getBytes(java.nio.charset.StandardCharsets.UTF_8);
                exchange.sendResponseHeaders(providerStatus,body.length);exchange.getResponseBody().write(body);exchange.close();
            });
            provider.start();
        } catch (java.io.IOException e) { throw new ExceptionInInitializerError(e); }
    }
    @DynamicPropertySource static void config(DynamicPropertyRegistry r) {
        r.add("travelai.vision.url", () -> "http://127.0.0.1:" + provider.getAddress().getPort());
        r.add("travelai.vision.internal-token", () -> "synthetic-internal-only");
        r.add("travelai.vision.timeout-ms", () -> "200");
    }
    @AfterAll static void stop() { provider.stop(0); }
    @Autowired MockMvc mvc;
    @Autowired UserRepository users;
    @Autowired SessionService sessions;
    @Autowired MonetizationService monetization;
    @Autowired VisionRequestLedger ledger;
    @Autowired org.springframework.jdbc.core.JdbcTemplate jdbc;
    @Autowired com.fasterxml.jackson.databind.ObjectMapper json;
    SessionService.Actor actor;
    String token;
    @BeforeEach void setup() {
        calls.set(0); chatCalls.set(0); chatEntered=new CountDownLatch(1); chatRelease=new CountDownLatch(1); delayMs=0; providerStatus=200;
        var user = users.saveAndFlush(User.builder().name("Vision gate").email(UUID.randomUUID()+"@travelai.test")
                .password("Password#12345").role("USER").status("active").build());
        actor = new SessionService.Actor(user.getId(), "USER");
        token = "Bearer " + sessions.login(user.getEmail(), "Password#12345").get("token");
    }
    MockMultipartFile image() { return new MockMultipartFile("file", "test.jpg", "image/jpeg", new byte[]{(byte)255,(byte)216,(byte)255,0}); }
    int send(String bearer, String key) throws Exception {
        var req = multipart("/api/vision/recognize").file(image()).param("consent", "true")
                .header("Idempotency-Key", key).header("X-TravelAI-Internal", "forged")
                .header("X-User-Id", "1").header("X-Quota-Remaining", "99999");
        if (bearer != null) req.header("Authorization", bearer);
        return mvc.perform(req).andReturn().getResponse().getStatus();
    }
    @Test void anonymousAndSpoofedHeadersCannotInvokeProvider() throws Exception {
        assertEquals(401, send(null, "guest")); assertEquals(0, calls.get());
        mvc.perform(post("/api/ai/detect").header("Authorization",token)).andExpect(status().isGone());
        assertEquals(0, calls.get());
    }
    @Test void missingMultipartFieldsAndKeyAreProblemDetailsWithoutAdmission() throws Exception {
        mvc.perform(multipart("/api/vision/recognize").file(image()).param("consent","true").header("Authorization",token))
                .andExpect(status().isBadRequest()).andExpect(content().contentTypeCompatibleWith("application/problem+json"));
        mvc.perform(multipart("/api/vision/recognize").param("consent","true").header("Authorization",token).header("Idempotency-Key","missing-file"))
                .andExpect(status().isBadRequest()).andExpect(content().contentTypeCompatibleWith("application/problem+json"));
        assertEquals(0,calls.get()); assertEquals(0,monetization.getAiQuota(actor).get("usedToday"));
    }
    @Test void quotaGateAndReplayUseRealDatabase() throws Exception {
        assertEquals(200, send(token, "same-request"));
        assertEquals(200, send(token, "same-request"));
        assertEquals(1, calls.get()); assertEquals(1, monetization.getAiQuota(actor).get("usedToday"));
        for(int i=1;i<10;i++) monetization.consumeAiQuota(actor);
        assertEquals(429, send(token, "exhausted")); assertEquals(1,calls.get());
        assertEquals(10, monetization.getAiQuota(actor).get("usedToday"));
    }
    @Test void concurrentLastSlotDispatchesAtMostOnce() throws Exception {
        for(int i=0;i<9;i++) monetization.consumeAiQuota(actor);
        var pool=Executors.newFixedThreadPool(2); var start=new CountDownLatch(1);
        try {
            var a=pool.submit(()->{start.await();return send(token,"race-a");});
            var b=pool.submit(()->{start.await();return send(token,"race-b");});
            start.countDown();
            assertEquals(Set.of(200,429),new HashSet<>(List.of(a.get(5,TimeUnit.SECONDS),b.get(5,TimeUnit.SECONDS))));
            assertEquals(1,calls.get()); assertEquals(10,monetization.getAiQuota(actor).get("usedToday"));
        } finally {pool.shutdownNow();}
    }
    @Test void concurrentSameKeyNeverDoubleConsumesOrDispatches() throws Exception {
        delayMs=80;
        var pool=Executors.newFixedThreadPool(2); var start=new CountDownLatch(1);
        try {
            var a=pool.submit(()->{start.await();return send(token,"same-race");});
            var b=pool.submit(()->{start.await();return send(token,"same-race");});
            start.countDown();
            var statuses=List.of(a.get(5,TimeUnit.SECONDS),b.get(5,TimeUnit.SECONDS));
            assertTrue(statuses.contains(200));
            assertTrue(statuses.stream().allMatch(code->code==200 || code==409));
            assertEquals(1,calls.get()); assertEquals(1,monetization.getAiQuota(actor).get("usedToday"));
        } finally {pool.shutdownNow();}
    }
    @Test void changedImageCannotReuseSuccessfulKeyAndInvalidInputDoesNotConsume() throws Exception {
        mvc.perform(multipart("/api/vision/recognize").file(image()).param("consent","false")
                .header("Authorization",token).header("Idempotency-Key","no-consent")).andExpect(status().isBadRequest());
        mvc.perform(multipart("/api/vision/recognize").file(new MockMultipartFile("file","bad.jpg","image/jpeg",new byte[]{1,2,3}))
                .param("consent","true").header("Authorization",token).header("Idempotency-Key","bad-image"))
                .andExpect(status().isUnsupportedMediaType());
        assertEquals(0,calls.get()); assertEquals(0,monetization.getAiQuota(actor).get("usedToday"));
        assertEquals(200,send(token,"changed-image"));
        mvc.perform(multipart("/api/vision/recognize").file(new MockMultipartFile("file","new.jpg","image/jpeg",new byte[]{(byte)255,(byte)216,(byte)255,1}))
                .param("consent","true").header("Authorization",token).header("Idempotency-Key","changed-image"))
                .andExpect(status().isConflict());
        assertEquals(1,calls.get()); assertEquals(1,monetization.getAiQuota(actor).get("usedToday"));
    }
    @Test void unlimitedAdminStillUsesGatewayWithoutWritingDailyQuota() throws Exception {
        var user=users.findById(actor.id()).orElseThrow(); user.setRole("ADMIN"); users.saveAndFlush(user);
        actor=new SessionService.Actor(user.getId(),"ADMIN");
        token="Bearer "+sessions.login(user.getEmail(),"Password#12345").get("token");
        assertEquals(200,send(token,"admin-image"));
        assertEquals(1,calls.get()); assertEquals(0,monetization.getAiQuota(actor).get("usedToday"));
    }
    @Test void chatAndRecognitionCompeteAtomicallyForTheSameLastSlot() throws Exception {
        for(int i=0;i<9;i++) monetization.consumeAiQuota(actor);
        var controller=new com.travelai.backend.controller.AiController(json,"synthetic-test-key","gemini-test",ledger,
                "http://127.0.0.1:"+provider.getAddress().getPort());
        var chatMvc=org.springframework.test.web.servlet.setup.MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new com.travelai.backend.security.ApiErrors()).build();
        var pool=Executors.newSingleThreadExecutor();
        try {
            var chat=pool.submit(()->chatMvc.perform(post("/api/ai/chat").requestAttr("travelai.actor",actor)
                    .contentType("application/json").content("{\"messages\":[{\"role\":\"user\",\"text\":\"Travel suggestion\"}]}"))
                    .andReturn().getResponse().getStatus());
            assertTrue(chatEntered.await(3,TimeUnit.SECONDS),"Fake chat provider was not reached");
            int recognitionStatus=send(token,"while-chat-in-flight");
            chatRelease.countDown();
            assertEquals(429,recognitionStatus,"Recognition must not dispatch while chat holds the last slot");
            assertEquals(200,chat.get(5,TimeUnit.SECONDS));
            assertEquals(0,calls.get());assertEquals(1,chatCalls.get());
            assertEquals(10,monetization.getAiQuota(actor).get("usedToday"));
        } finally {chatRelease.countDown();pool.shutdownNow();}
    }
    @Test void failedChatRefundsItsReservationOnlyOnceAndRateLimitDoesNotAdmit() throws Exception {
        for(int i=0;i<9;i++) monetization.consumeAiQuota(actor);
        providerStatus=503;
        var controller=new com.travelai.backend.controller.AiController(json,"synthetic-test-key","gemini-test",ledger,
                "http://127.0.0.1:"+provider.getAddress().getPort());
        var chatMvc=org.springframework.test.web.servlet.setup.MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new com.travelai.backend.security.ApiErrors()).build();
        var pool=Executors.newSingleThreadExecutor();
        try {
            var chat=pool.submit(()->chatMvc.perform(post("/api/ai/chat").requestAttr("travelai.actor",actor)
                    .contentType("application/json").content("{\"messages\":[{\"role\":\"user\",\"text\":\"Travel suggestion\"}]}"))
                    .andReturn().getResponse().getStatus());
            assertTrue(chatEntered.await(3,TimeUnit.SECONDS));
            assertEquals(10,monetization.getAiQuota(actor).get("usedToday"),"Chat must reserve before provider I/O");
            chatRelease.countDown();assertEquals(502,chat.get(5,TimeUnit.SECONDS));
            assertEquals(9,monetization.getAiQuota(actor).get("usedToday"));
            chatMvc.perform(post("/api/ai/chat").requestAttr("travelai.actor",actor).contentType("application/json")
                    .content("{\"messages\":[{\"role\":\"user\",\"text\":\"Retry\"}]}"))
                    .andExpect(status().isTooManyRequests());
            assertEquals(1,chatCalls.get());assertEquals(9,monetization.getAiQuota(actor).get("usedToday"));
            String id=jdbc.queryForObject("select id from vision_attempts where quota_row_id like ? and response_status=502",String.class,actor.id()+":%");
            providerStatus=200;assertEquals(200,send(token,"after-refund"));
            org.springframework.test.util.ReflectionTestUtils.invokeMethod(ledger,"refundChat",id);
            assertEquals(10,monetization.getAiQuota(actor).get("usedToday"),"Duplicate refund must not return another request's quota");
        } finally {chatRelease.countDown();pool.shutdownNow();}
    }
    @Test void voiceCannotCallProviderWhenSharedQuotaIsExhausted() throws Exception {
        for(int i=0;i<10;i++) monetization.consumeAiQuota(actor);
        var controller=new com.travelai.backend.controller.AiController(json,"synthetic-test-key","gemini-test",ledger,
                "http://127.0.0.1:"+provider.getAddress().getPort());
        var chatMvc=org.springframework.test.web.servlet.setup.MockMvcBuilders.standaloneSetup(controller)
                .setControllerAdvice(new com.travelai.backend.security.ApiErrors()).build();
        byte[] webm={0x1a,0x45,(byte)0xdf,(byte)0xa3,0,0,0,0,0,0,0,0};
        String audio="VOICE_V1|audio/webm|"+Base64.getEncoder().encodeToString(webm);
        chatMvc.perform(post("/api/ai/voice").requestAttr("travelai.actor",actor).contentType("application/json")
                .content(json.writeValueAsString(Map.of("audio",audio)))).andExpect(status().isTooManyRequests());
        assertEquals(0,chatCalls.get());assertEquals(0,calls.get());assertEquals(10,monetization.getAiQuota(actor).get("usedToday"));
    }
    @Test void providerFailureIsChargedOnceAndSameKeyDoesNotRetry() throws Exception {
        providerStatus=503;
        assertEquals(502,send(token,"failed")); assertEquals(502,send(token,"failed"));
        assertEquals(1,calls.get()); assertEquals(1,monetization.getAiQuota(actor).get("usedToday"));
        providerStatus=200;
        assertEquals(200,send(token,"explicit-new-attempt")); assertEquals(2,calls.get());
    }
    @Test void timeoutDoesNotRefundOrRedispatchOnRetry() throws Exception {
        delayMs=600;
        assertEquals(504,send(token,"timeout")); assertEquals(504,send(token,"timeout"));
        assertEquals(1,calls.get()); assertEquals(1,monetization.getAiQuota(actor).get("usedToday"));
    }
}
