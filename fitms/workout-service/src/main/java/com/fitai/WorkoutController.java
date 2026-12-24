package com.fitai;

import jakarta.validation.Valid;
import java.util.List;
import org.springframework.kafka.core.KafkaTemplate;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api")
public class WorkoutController {
    private final WorkoutRepository repo;
    private final KafkaTemplate<String, String> kafka;

    public WorkoutController(WorkoutRepository repo, KafkaTemplate<String, String> kafka) {
        this.repo = repo;
        this.kafka = kafka;
    }

    @GetMapping("/workouts")
    public List<Workout> list() { return repo.findTop50ByOrderByDateDescIdDesc(); }

    @PostMapping("/workouts")
    public Workout add(@Valid @RequestBody Workout w) {
        w.id = null;
        Workout saved = repo.save(w);
        kafka.send("workouts", saved.date + " " + saved.type + " " + saved.duration + " min " + saved.calories + " kcal");
        return saved;
    }

    @DeleteMapping("/workouts/{id}")
    public void delete(@PathVariable Long id) { repo.deleteById(id); }
}
