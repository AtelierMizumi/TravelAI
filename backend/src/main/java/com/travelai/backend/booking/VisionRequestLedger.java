package com.travelai.backend.booking;

import com.travelai.backend.security.SessionService.Actor;
import jakarta.persistence.EntityManager;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.http.HttpStatus;
import org.springframework.web.server.ResponseStatusException;
import java.util.Objects;

@Service
@Transactional
public class VisionRequestLedger {
    private final EntityManager em;
    private final MonetizationService monetization;
    public VisionRequestLedger(EntityManager em, MonetizationService monetization) {
        this.em=em; this.monetization=monetization;
    }
    public record Outcome(int status, String body) {}
    public Outcome reserve(Actor actor, String id, String digest) {
        var inserted=em.createNativeQuery("""
                INSERT INTO vision_attempts (id, input_digest, response_status) VALUES (:id, :digest, 0)
                ON CONFLICT (id) DO NOTHING RETURNING id
                """).setParameter("id",id).setParameter("digest",digest).getResultList();
        if(inserted.isEmpty()) {
            var existing=em.find(VisionAttempt.class,id);
            if(!Objects.equals(digest,existing.inputDigest))
                throw new ResponseStatusException(HttpStatus.CONFLICT,"Idempotency-Key already used for another image");
            if(existing.responseStatus==0)
                throw new ResponseStatusException(HttpStatus.CONFLICT,"Recognition attempt is pending; retry with the same key later");
            return new Outcome(existing.responseStatus,existing.responseBody);
        }
        // This transaction commits BEFORE provider I/O. The existing per-user
        // atomic upsert arbitrates the last quota slot across all AI consumers.
        var quota=monetization.consumeAiQuota(actor);
        if(!Boolean.TRUE.equals(quota.get("unlimited"))) {
            em.find(VisionAttempt.class,id).quotaRowId=actor.id()+":"+quota.get("usageDate");
        }
        return null;
    }
    public String reserveChat(Actor actor) {
        String id="chat-"+java.util.UUID.randomUUID();
        reserve(actor,id,id);
        return id;
    }
    public void refundChat(String id) {
        var attempt=em.find(VisionAttempt.class,id,jakarta.persistence.LockModeType.PESSIMISTIC_WRITE);
        if(attempt==null || attempt.responseStatus!=0) return;
        if(attempt.quotaRowId!=null) {
            int changed=em.createNativeQuery("UPDATE ai_daily_usage SET used_count=used_count-1 WHERE id=:id AND used_count>0")
                    .setParameter("id",attempt.quotaRowId).executeUpdate();
            if(changed!=1) throw new IllegalStateException("Missing reserved AI quota");
        }
        attempt.responseStatus=502;
    }
    public void complete(String id, Outcome outcome) {
        var attempt=em.find(VisionAttempt.class,id);
        attempt.responseStatus=outcome.status(); attempt.responseBody=outcome.body();
    }
}
