package com.example.hrmseurekaserver;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.netflix.eureka.server.EnableEurekaServer;
import org.springframework.http.converter.json.GsonBuilderUtils;

@SpringBootApplication
@EnableEurekaServer
public class HrmseurekaserverApplication {

    public static void main(String[] args) {
        SpringApplication.run(HrmseurekaserverApplication.class, args);
        System.out.println("HRMS application started");
    }
}
