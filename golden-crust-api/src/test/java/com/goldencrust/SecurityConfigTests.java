package com.goldencrust;

import java.io.IOException;
import java.nio.charset.StandardCharsets;

import org.junit.jupiter.api.Test;
import org.springframework.core.io.ByteArrayResource;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class SecurityConfigTests {
    private final SecurityConfig config = new SecurityConfig();

    private ByteArrayResource memberFile(String contents) {
        return new ByteArrayResource(contents.getBytes(StandardCharsets.UTF_8));
    }

    @Test
    void loadsOnlyConfiguredMembersWithTheirOwnHashes() throws IOException {
        var encoder = new BCryptPasswordEncoder(4);
        var first = encoder.encode("first-test-password");
        var second = encoder.encode("second-test-password");
        var members = config.members(memberFile("alex=" + first + "\nsam=" + second));

        assertThat(members.loadUserByUsername("alex").getPassword()).isEqualTo(first);
        assertThat(members.loadUserByUsername("sam").getPassword()).isEqualTo(second);
        assertThat(members.userExists("unknown")).isFalse();
    }

    @Test
    void exampleFileWithOnlyCommentsCreatesNoDefaultAccount() throws IOException {
        var members = config.members(memberFile("# example=placeholder\n"));
        assertThat(members.userExists("example")).isFalse();
        assertThat(members.userExists("user")).isFalse();
    }

    @Test
    void refusesPlaintextMemberPasswords() {
        var file = memberFile("tester=plaintext");
        assertThatThrownBy(() -> config.members(file))
                .isInstanceOf(IllegalStateException.class)
                .hasMessageContaining("BCrypt")
                .hasMessageNotContaining("plaintext");
    }
}
