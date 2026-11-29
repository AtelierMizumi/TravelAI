package com.travelai.backend.booking;

import com.fasterxml.jackson.databind.ObjectMapper;
import com.travelai.backend.security.SessionService.Actor;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;
import org.springframework.web.server.ResponseStatusException;
import java.io.IOException;
import java.net.URI;
import java.net.http.*;
import java.nio.charset.StandardCharsets;
import java.security.*;
import java.time.Duration;
import java.util.*;

@Service
public class VisionGateway {
    private final VisionRequestLedger ledger;
    private final ObjectMapper json;
    private final String url, token;
    private final Duration timeout;
    private final HttpClient client=HttpClient.newBuilder().connectTimeout(Duration.ofSeconds(5)).build();
    public VisionGateway(VisionRequestLedger ledger, ObjectMapper json,
            @Value("${travelai.vision.url:http://ai-v2:8000}") String url,
            @Value("${travelai.vision.internal-token:}") String token,
            @Value("${travelai.vision.timeout-ms:45000}") long timeoutMs) {
        this.ledger=ledger;this.json=json;this.url=url.replaceAll("/+$","");this.token=token;this.timeout=Duration.ofMillis(timeoutMs);
    }
    public VisionRequestLedger.Outcome recognize(Actor actor, MultipartFile file, boolean consent, String key) throws IOException {
        if(key==null || key.isBlank() || key.length()>128) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Idempotency-Key (1–128 characters) is required");
        if(!consent || file.isEmpty() || file.getSize()>=10*1024*1024) throw new ResponseStatusException(HttpStatus.BAD_REQUEST,"Consent and an image smaller than 10MB are required");
        byte[] image=file.getBytes();
        boolean jpeg=image.length>=3 && image[0]==(byte)255 && image[1]==(byte)216 && image[2]==(byte)255;
        boolean png=image.length>=8 && Arrays.equals(Arrays.copyOf(image,8),new byte[]{(byte)137,80,78,71,13,10,26,10});
        boolean webp=image.length>=12 && new String(image,0,4,StandardCharsets.US_ASCII).equals("RIFF") && new String(image,8,4,StandardCharsets.US_ASCII).equals("WEBP");
        if(!jpeg && !png && !webp) throw new ResponseStatusException(HttpStatus.UNSUPPORTED_MEDIA_TYPE,"Unsupported image signature");
        if(token.isBlank()) throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE,"Recognition is not configured");
        String id=digest((actor.id()+":"+key).getBytes(StandardCharsets.UTF_8));
        var previous=ledger.reserve(actor,id,digest(image));
        if(previous!=null) return previous;
        String boundary="travelai-"+UUID.randomUUID();
        String mime=jpeg?"image/jpeg":png?"image/png":"image/webp";
        byte[] head=("--"+boundary+"\r\nContent-Disposition: form-data; name=\"consent\"\r\n\r\ntrue\r\n--"+boundary+"\r\nContent-Disposition: form-data; name=\"file\"; filename=\"image\"\r\nContent-Type: "+mime+"\r\n\r\n").getBytes(StandardCharsets.UTF_8);
        var request=HttpRequest.newBuilder(URI.create(url+"/detect")).timeout(timeout)
                .header("X-TravelAI-Internal",token).header("Content-Type","multipart/form-data; boundary="+boundary)
                .POST(HttpRequest.BodyPublishers.concat(HttpRequest.BodyPublishers.ofByteArray(head),HttpRequest.BodyPublishers.ofByteArray(image),HttpRequest.BodyPublishers.ofString("\r\n--"+boundary+"--\r\n"))).build();
        VisionRequestLedger.Outcome outcome;
        try {
            var result=client.send(request,HttpResponse.BodyHandlers.ofString());
            if(result.statusCode()!=200) outcome=failure(502,"Recognition provider failed");
            else {
                var data=json.readTree(result.body());
                outcome=data!=null && data.path("success").isBoolean() && data.path("description").isTextual()
                        ? new VisionRequestLedger.Outcome(200,result.body()) : failure(502,"Invalid recognition response");
            }
        } catch(HttpTimeoutException e) { outcome=failure(504,"Recognition timed out. Retry to retrieve this attempt; selecting the image again starts a new quota attempt"); }
          catch(InterruptedException e) { Thread.currentThread().interrupt();outcome=failure(502,"Recognition interrupted"); }
          catch(IOException e) { outcome=failure(502,"Recognition unavailable"); }
        ledger.complete(id,outcome);
        return outcome;
    }
    private VisionRequestLedger.Outcome failure(int status,String detail) throws IOException {
        return new VisionRequestLedger.Outcome(status,json.writeValueAsString(Map.of("type","about:blank","title",HttpStatus.valueOf(status).getReasonPhrase(),"status",status,"detail",detail)));
    }
    private static String digest(byte[] bytes) {
        try {return HexFormat.of().formatHex(MessageDigest.getInstance("SHA-256").digest(bytes));}
        catch(NoSuchAlgorithmException e) {throw new IllegalStateException(e);}
    }
}
