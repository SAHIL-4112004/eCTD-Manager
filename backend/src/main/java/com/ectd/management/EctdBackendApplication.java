package com.ectd.management;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.data.jpa.repository.config.EnableJpaAuditing;

@SpringBootApplication
@EnableJpaAuditing
public class EctdBackendApplication {

    public static void main(String[] args) {
        SpringApplication.run(EctdBackendApplication.class, args);
    }
}
