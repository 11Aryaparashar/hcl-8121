package org.example.payrollservice.repository;

import org.example.payrollservice.*;

import java.util.Optional;

import org.example.payrollservice.entity.SalaryStructure;
import org.springframework.data.jpa.repository.JpaRepository;



public interface SalaryStructureRepository
        extends JpaRepository<SalaryStructure, Long> {

    Optional<SalaryStructure> findByEmployeeId(Long employeeId);
}