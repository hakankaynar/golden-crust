package com.goldencrust;

import java.security.Principal;

import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RestController;

@RestController
class SessionController {
    record Session(String username) {}

    @GetMapping("/api/session")
    Session session(Principal principal) {
        return new Session(principal.getName());
    }
}
