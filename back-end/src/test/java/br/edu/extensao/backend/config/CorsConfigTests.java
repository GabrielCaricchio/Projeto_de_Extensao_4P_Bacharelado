package br.edu.extensao.backend.config;

import br.edu.extensao.backend.controller.PageController;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.webmvc.test.autoconfigure.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.test.context.TestPropertySource;
import org.springframework.test.web.servlet.MockMvc;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.options;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.header;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(controllers = PageController.class)
@Import(CorsConfig.class)
@TestPropertySource(properties = {
        "frontend.url=http://localhost:4200",
        "cors.allowed-origins=http://localhost:4200, , http://127.0.0.1:4200,"
})
class CorsConfigTests {

    @Autowired
    private MockMvc mockMvc;

    @Test
    void allowsPreflightFromConfiguredFrontendOrigin() throws Exception {
        mockMvc.perform(options("/api/chat")
                        .header("Origin", "http://localhost:4200")
                        .header("Access-Control-Request-Method", "POST")
                        .header("Access-Control-Request-Headers", "Content-Type"))
                .andExpect(status().isOk())
                .andExpect(header().string("Access-Control-Allow-Origin", "http://localhost:4200"))
                .andExpect(header().string("Access-Control-Allow-Credentials", "true"));
    }

    @Test
    void rejectsPreflightFromUnlistedOrigin() throws Exception {
        mockMvc.perform(options("/api/chat")
                        .header("Origin", "https://evil.example")
                        .header("Access-Control-Request-Method", "POST"))
                .andExpect(status().isForbidden())
                .andExpect(header().doesNotExist("Access-Control-Allow-Origin"));
    }
}
