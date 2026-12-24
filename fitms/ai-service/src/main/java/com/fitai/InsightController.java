package com.fitai;

import java.util.Map;
import org.springframework.kafka.annotation.KafkaListener;
import org.springframework.web.bind.annotation.*;

@RestController
public class InsightController {
    private final GeminiService gemini;
    private volatile String latest = "Save a workout, wait a few seconds, then click again.";

    public InsightController(GeminiService gemini) { this.gemini = gemini; }

    @KafkaListener(topics = "workouts", groupId = "ai-service")
    public void onWorkout(String workout) { latest = gemini.insight(workout); }

    @GetMapping("/api/insight")
    public Map<String, String> insight() { return Map.of("text", latest); }
}
