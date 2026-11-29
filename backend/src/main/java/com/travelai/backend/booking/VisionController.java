package com.travelai.backend.booking;

import com.travelai.backend.security.ApiSecurity;
import jakarta.servlet.http.HttpServletRequest;
import org.springframework.http.*;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;
import java.io.IOException;

@RestController
@RequestMapping("/api/vision")
public class VisionController {
    private final VisionGateway gateway;
    public VisionController(VisionGateway gateway) {this.gateway=gateway;}
    @PostMapping(value="/recognize",consumes=MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<String> recognize(HttpServletRequest request,@RequestParam MultipartFile file,
            @RequestParam(defaultValue="false") boolean consent,@RequestHeader("Idempotency-Key") String key) throws IOException {
        var result=gateway.recognize(ApiSecurity.actor(request),file,consent,key);
        return ResponseEntity.status(result.status()).contentType(result.status()==200?MediaType.APPLICATION_JSON:MediaType.APPLICATION_PROBLEM_JSON).body(result.body());
    }
}
