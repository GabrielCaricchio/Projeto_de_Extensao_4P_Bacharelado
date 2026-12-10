package br.edu.extensao.backend.controller;

import com.sun.net.httpserver.HttpServer;
import org.junit.jupiter.api.AfterAll;
import org.junit.jupiter.api.BeforeAll;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import java.io.IOException;
import java.io.OutputStream;
import java.net.InetSocketAddress;
import java.net.ServerSocket;
import java.nio.charset.StandardCharsets;
import java.time.Duration;
import java.util.concurrent.atomic.AtomicLong;
import java.util.concurrent.atomic.AtomicReference;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = ChatController.class)
class ChatControllerTests {

    private static HttpServer mockChatbotServer;
    private static final AtomicReference<String> lastForwardedBody = new AtomicReference<>("");
    private static final AtomicReference<Integer> nextStatusCode = new AtomicReference<>(200);
    private static final AtomicLong nextDelayMillis = new AtomicLong(0);
    private static final AtomicReference<String> nextResponseBody = new AtomicReference<>(
            "{\"reply\":\"Resposta educativa\",\"sender\":\"CyberBot\",\"timestamp\":\"2026-12-07T19:00:00\"}"
    );
    private static int serverPort;

    @Autowired
    private MockMvc mockMvc;

    @BeforeAll
    static void startMockChatbot() throws IOException {
        mockChatbotServer = HttpServer.create(new InetSocketAddress("127.0.0.1", 0), 0);
        serverPort = mockChatbotServer.getAddress().getPort();
        mockChatbotServer.createContext("/api/chat", exchange -> {
            byte[] requestBytes = exchange.getRequestBody().readAllBytes();
            lastForwardedBody.set(new String(requestBytes, StandardCharsets.UTF_8));

            long delayMs = nextDelayMillis.getAndSet(0);
            if (delayMs > 0) {
                try {
                    Thread.sleep(delayMs);
                } catch (InterruptedException ignored) {
                    Thread.currentThread().interrupt();
                }
            }

            int status = nextStatusCode.get();
            byte[] responseBytes = nextResponseBody.get().getBytes(StandardCharsets.UTF_8);
            exchange.getResponseHeaders().add("Content-Type", "application/json; charset=UTF-8");
            exchange.sendResponseHeaders(status, responseBytes.length == 0 ? -1 : responseBytes.length);
            if (responseBytes.length > 0) {
                try (OutputStream out = exchange.getResponseBody()) {
                    out.write(responseBytes);
                }
            } else {
                exchange.close();
            }
        });
        mockChatbotServer.start();
    }

    @AfterAll
    static void stopMockChatbot() {
        if (mockChatbotServer != null) {
            mockChatbotServer.stop(0);
        }
    }

    @DynamicPropertySource
    static void registerChatbotUrl(DynamicPropertyRegistry registry) {
        registry.add("chatbot.url", () -> "http://127.0.0.1:" + serverPort);
    }

    @Test
    void forwardsTrimmedMessageAndReturnsChatbotResponse() throws Exception {
        nextStatusCode.set(200);
        nextResponseBody.set(
                "{\"reply\":\"Nunca clique em links suspeitos.\",\"sender\":\"CyberBot\",\"timestamp\":\"2026-12-07T19:00:00\"}"
        );

        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"   O que é phishing?   \"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.reply").value("Nunca clique em links suspeitos."))
                .andExpect(jsonPath("$.sender").value("CyberBot"))
                .andExpect(jsonPath("$.timestamp").value("2026-12-07T19:00:00"));

        assertThat(lastForwardedBody.get()).contains("\"message\":\"O que é phishing?\"");
    }

    @Test
    void normalizesMissingOrNullRequestBodyToEmptyString() throws Exception {
        nextStatusCode.set(200);
        nextResponseBody.set(
                "{\"reply\":\"Por favor, digite sua dúvida!\",\"sender\":\"CyberBot\",\"timestamp\":\"2026-12-07T19:00:00\"}"
        );

        mockMvc.perform(post("/api/chat"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sender").value("CyberBot"));

        assertThat(lastForwardedBody.get()).isEqualTo("{\"message\":\"\"}");

        lastForwardedBody.set("");
        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":null}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.sender").value("CyberBot"));

        assertThat(lastForwardedBody.get()).isEqualTo("{\"message\":\"\"}");
    }

    @Test
    void returnsBadGatewayWhenUpstreamRespondsWithError() throws Exception {
        nextStatusCode.set(500);
        nextResponseBody.set("{\"detail\":\"internal error\"}");

        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"oi\"}"))
                .andExpect(status().isBadGateway());
    }

    @Test
    void returnsBadGatewayWhenUpstreamIsUnreachable() throws Exception {
        int unusedPort;
        try (ServerSocket socket = new ServerSocket(0)) {
            unusedPort = socket.getLocalPort();
        }

        ChatController unreachableController = new ChatController("http://127.0.0.1:" + unusedPort);
        org.springframework.test.web.servlet.setup.MockMvcBuilders
                .standaloneSetup(unreachableController)
                .build()
                .perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"oi\"}"))
                .andExpect(status().isBadGateway());
    }

    @Test
    void returnsBadGatewayWhenUpstreamReturnsEmptyBody() throws Exception {
        nextStatusCode.set(200);
        nextResponseBody.set("");

        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"oi\"}"))
                .andExpect(status().isBadGateway());
    }

    @Test
    void returnsBadGatewayWhenUpstreamReturnsInvalidJson() throws Exception {
        nextStatusCode.set(200);
        nextResponseBody.set("not-valid-json");

        mockMvc.perform(post("/api/chat")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"message\":\"oi\"}"))
                .andExpect(status().isBadGateway());
    }

    @Test
    void returnsBadGatewayWhenUpstreamTimesOut() throws Exception {
        nextStatusCode.set(200);
        nextDelayMillis.set(300);
        nextResponseBody.set(
                "{\"reply\":\"tarde demais\",\"sender\":\"CyberBot\",\"timestamp\":\"2026-12-07T19:00:00\"}"
        );

        try {
            ChatController shortTimeoutController = new ChatController(
                    "http://127.0.0.1:" + serverPort,
                    Duration.ofMillis(50)
            );
            org.springframework.test.web.servlet.setup.MockMvcBuilders
                    .standaloneSetup(shortTimeoutController)
                    .build()
                    .perform(post("/api/chat")
                            .contentType(MediaType.APPLICATION_JSON)
                            .content("{\"message\":\"oi\"}"))
                    .andExpect(status().isBadGateway());
        } finally {
            nextDelayMillis.set(0);
        }
    }
}
