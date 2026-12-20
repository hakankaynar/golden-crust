package com.goldencrust;

import java.nio.CharBuffer;
import java.nio.charset.StandardCharsets;
import java.util.Arrays;

import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;

public class PasswordHash {
    public static void main(String[] args) {
        var console = System.console();
        if (console == null) {
            throw new IllegalStateException("Run this command in an interactive terminal.");
        }
        char[] password = console.readPassword("New member password: ");
        if (password == null) {
            return;
        }
        try {
            var input = CharBuffer.wrap(password);
            if (input.isEmpty() || StandardCharsets.UTF_8.encode(input.duplicate()).remaining() > 72) {
                throw new IllegalArgumentException("Enter a password of 1 to 72 UTF-8 bytes.");
            }
            console.printf("%s%n", new BCryptPasswordEncoder(12).encode(input));
        } finally {
            Arrays.fill(password, '\0');
        }
    }
}
