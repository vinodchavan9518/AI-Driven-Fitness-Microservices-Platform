package com.fitai;

import jakarta.persistence.*;
import jakarta.validation.constraints.*;
import java.time.LocalDate;

@Entity
public class Workout {
    @Id @GeneratedValue(strategy = GenerationType.IDENTITY)
    public Long id;
    @NotBlank @Column(name = "workout_type") public String type;
    @NotNull @Column(name = "workout_date") public LocalDate date;
    @Min(1) @Max(1440) public int duration;
    @Min(0) @Max(10000) public int calories;
    public String notes;
}
