package org.example.payrollservice;

import org.springframework.boot.SpringApplication;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.cloud.client.discovery.EnableDiscoveryClient;
import org.springframework.cloud.openfeign.EnableFeignClients;

@SpringBootApplication
@EnableDiscoveryClient
@EnableFeignClients(basePackages = "org.example.payrollservice.client")
public class HrmspayrollApplication {

    public static void main(String[] args) {
        SpringApplication.run(HrmspayrollApplication.class, args);
    }
}