package com.fitai;

import com.fasterxml.jackson.databind.JsonNode;
import java.util.List;
import java.util.Map;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.web.client.RestClient;

@Service
public class GeminiService {
    private final RestClient http = RestClient.create("https://generativelanguage.googleapis.com");
    @Value("${gemini.key}") private String key;
    @Value("${gemini.model}") private String model;

    public String insight(String workout) {
        if (key.isBlank()) return "Set GEMINI_API_KEY to get AI insights.";
        String prompt = "You are a fitness coach. Give 3 short, safe tips for this workout: " + workout;
        try {
            JsonNode res = http.post().uri("/v1beta/models/{m}:generateContent", model)
                    .header("x-goog-api-key", key)
                    .body(Map.of("contents", List.of(Map.of("parts", List.of(Map.of("text", prompt))))))
                    .retrieve().body(JsonNode.class);
            return res.at("/candidates/0/content/parts/0/text").asText("No insight returned.");
        } catch (Exception e) {
            return "AI insight is unavailable right now. Check your API key and model name.";
        }
    }
}
