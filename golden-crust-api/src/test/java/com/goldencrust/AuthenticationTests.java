package com.goldencrust;

import java.io.IOException;
import java.nio.file.Files;

import jakarta.servlet.http.Cookie;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.webmvc.test.autoconfigure.AutoConfigureMockMvc;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.mock.web.MockHttpSession;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.cookie;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@SpringBootTest
@AutoConfigureMockMvc
class AuthenticationTests {
    @Autowired
    MockMvc mvc;

    @DynamicPropertySource
    static void testMembers(DynamicPropertyRegistry registry) throws IOException {
        var file = Files.createTempFile("test-members", ".properties");
        file.toFile().deleteOnExit();
        Files.writeString(file, "tester=" + new BCryptPasswordEncoder(4).encode("test-only"));
        registry.add("golden-crust.users", () -> file.toUri().toString());
    }

    private Cookie anonymousToken() throws Exception {
        return mvc.perform(get("/api/session"))
                .andExpect(status().isUnauthorized())
                .andExpect(cookie().exists("XSRF-TOKEN"))
                .andReturn().getResponse().getCookie("XSRF-TOKEN");
    }

    @Test
    void refusesPlaintextMemberPasswords() {
        var file = new ByteArrayResource("tester=plaintext".getBytes(java.nio.charset.StandardCharsets.UTF_8));
        assertThatThrownBy(() -> new SecurityConfig().members(file))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("BCrypt");
    }

    @Test
    void anonymousRequestsAreDeniedByDefault() throws Exception {
        mvc.perform(get("/api/places")).andExpect(status().isUnauthorized());
        mvc.perform(post("/api/login").param("username", "tester").param("password", "test-only"))
                .andExpect(status().isForbidden());
    }

    @Test
    void invalidCredentialsDoNotCreateASession() throws Exception {
        var token = anonymousToken();
        var result = mvc.perform(post("/api/login")
                        .cookie(token).header("X-XSRF-TOKEN", token.getValue())
                        .param("username", "tester").param("password", "wrong"))
                .andExpect(status().isUnauthorized()).andReturn();
        assertThat(result.getRequest().getSession(false)).isNull();
    }

    @Test
    void loginPersistsUntilCsrfProtectedLogout() throws Exception {
        var token = anonymousToken();
        var login = mvc.perform(post("/api/login")
                        .cookie(token).header("X-XSRF-TOKEN", token.getValue())
                        .param("username", "tester").param("password", "test-only"))
                .andExpect(status().isNoContent()).andReturn();
        var session = (MockHttpSession) login.getRequest().getSession(false);
        var memberToken = mvc.perform(get("/api/session").session(session))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.username").value("tester"))
                .andExpect(jsonPath("$.password").doesNotExist())
                .andReturn().getResponse().getCookie("XSRF-TOKEN");

        mvc.perform(post("/api/logout").session(session)).andExpect(status().isForbidden());
        mvc.perform(post("/api/logout").session(session)
                        .cookie(memberToken).header("X-XSRF-TOKEN", memberToken.getValue()))
                .andExpect(status().isNoContent());
        assertThat(session.isInvalid()).isTrue();
        mvc.perform(get("/api/session")).andExpect(status().isUnauthorized());
    }
}
