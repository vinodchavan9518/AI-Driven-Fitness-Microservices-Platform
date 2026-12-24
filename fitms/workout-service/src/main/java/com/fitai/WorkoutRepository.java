package com.fitai;

import java.util.List;
import org.springframework.data.jpa.repository.JpaRepository;

public interface WorkoutRepository extends JpaRepository<Workout, Long> {
    List<Workout> findTop50ByOrderByDateDescIdDesc();
}
