
package org.example.payrollservice.service;

import java.math.BigDecimal;
import java.math.RoundingMode;
import java.time.LocalDateTime;
import java.util.List;

import org.example.payrollservice.client.AttendanceResponse;
import org.example.payrollservice.client.AttendanceClient;
import org.example.payrollservice.entity.Payroll;
import org.example.payrollservice.entity.SalaryStructure;
import org.example.payrollservice.repository.PayrollRepository;
import org.example.payrollservice.repository.SalaryStructureRepository;

import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

@Service
public class PayrollService {

    private final SalaryStructureRepository salaryRepository;
    private final PayrollRepository payrollRepository;
    private final AttendanceClient attendanceClient;

    public PayrollService(
            SalaryStructureRepository salaryRepository,
            PayrollRepository payrollRepository,
            AttendanceClient attendanceClient) {

        this.salaryRepository = salaryRepository;
        this.payrollRepository = payrollRepository;
        this.attendanceClient = attendanceClient;
    }

    // Calculate salary using Attendance Service through Feign

    public Payroll calculateSalaryFromAttendance(
            Long empId,
            int month,
            int year,
            int totalWorkingDays) {

        if (totalWorkingDays <= 0) {
            throw new IllegalArgumentException(
                    "Total working days must be greater than zero");
        }

        AttendanceResponse attendance =
                attendanceClient.getMonthlyAttendance(
                        empId, month, year
                );

        if (attendance == null) {
            throw new IllegalArgumentException(
                    "Attendance details not found");
        }

        if (attendance.getPresentDays() > totalWorkingDays) {
            throw new IllegalArgumentException(
                    "Present days cannot exceed working days");
        }

        return calculateSalary(
                empId,
                month,
                year,
                totalWorkingDays,
                attendance.getPresentDays()
        );
    }

    // Add Salary Structure

    public SalaryStructure addSalaryStructure(
            SalaryStructure salaryStructure) {

        if (salaryStructure.getEmployeeId() == null) {
            throw new IllegalArgumentException(
                    "Employee ID is required");
        }

        if (salaryRepository.findByEmployeeId(
                salaryStructure.getEmployeeId()).isPresent()) {

            throw new IllegalArgumentException(
                    "Salary structure already exists");
        }

        return salaryRepository.save(salaryStructure);
    }

    // Get Salary Structure

    public SalaryStructure getSalaryStructure(Long employeeId) {

        return salaryRepository.findByEmployeeId(employeeId)
                .orElseThrow(() -> new RuntimeException(
                        "Salary structure not found"));
    }

    // Calculate Monthly Salary

    @Transactional
    public Payroll calculateSalary(
            Long empId,
            int month,
            int year,
            int totalWorkingDays,
            int presentDays) {

        // Validate month

        if (month < 1 || month > 12) {
            throw new IllegalArgumentException("Invalid month");
        }

        // Validate year

        if (year < 2000) {
            throw new IllegalArgumentException("Invalid year");
        }

        // Validate attendance

        if (totalWorkingDays <= 0 ||
                presentDays < 0 ||
                presentDays > totalWorkingDays) {

            throw new IllegalArgumentException(
                    "Invalid attendance details");
        }

        // Check duplicate payroll

        if (payrollRepository.findByEmployeeIdAndMonthAndYear(
                empId, month, year).isPresent()) {

            throw new IllegalArgumentException(
                    "Payroll already calculated for this month");
        }

        // Get employee salary structure

        SalaryStructure structure = getSalaryStructure(empId);

        BigDecimal basic = structure.getBasicSalary();
        BigDecimal hra = structure.getHra();
        BigDecimal allowance = structure.getOtherAllowance();

        BigDecimal monthlyPf = structure.getPf();
        BigDecimal monthlyEsi = structure.getEsi();

        // Calculate monthly gross salary

        BigDecimal grossSalary = basic
                .add(hra)
                .add(allowance)
                .setScale(2, RoundingMode.HALF_UP);

        // Calculate attendance ratio

        BigDecimal attendanceRatio =
                BigDecimal.valueOf(presentDays)
                        .divide(
                                BigDecimal.valueOf(totalWorkingDays),
                                10,
                                RoundingMode.HALF_UP
                        );

        // Calculate earned gross salary

        BigDecimal earnedGrossSalary = grossSalary
                .multiply(attendanceRatio)
                .setScale(2, RoundingMode.HALF_UP);

        // Calculate absence deduction

        BigDecimal absentDeduction = grossSalary
                .subtract(earnedGrossSalary)
                .setScale(2, RoundingMode.HALF_UP);

        // Calculate absent days

        int absentDays = totalWorkingDays - presentDays;

        // Calculate prorated PF

        BigDecimal pf = monthlyPf
                .multiply(attendanceRatio)
                .setScale(2, RoundingMode.HALF_UP);

        // Calculate prorated ESI

        BigDecimal esi = monthlyEsi
                .multiply(attendanceRatio)
                .setScale(2, RoundingMode.HALF_UP);

        // Calculate TOTAL deductions
        // Total deductions = Absence deduction + PF + ESI

        BigDecimal deductions = absentDeduction
                .add(pf)
                .add(esi)
                .setScale(2, RoundingMode.HALF_UP);

        // Calculate net salary

        BigDecimal netSalary = grossSalary
                .subtract(deductions)
                .setScale(2, RoundingMode.HALF_UP);

        // Prevent negative salary

        if (netSalary.signum() < 0) {
            netSalary = BigDecimal.ZERO;
        }

        // Create payroll record

        Payroll payroll = new Payroll();

        payroll.setEmployeeId(empId);
        payroll.setMonth(month);
        payroll.setYear(year);

        payroll.setTotalWorkingDays(totalWorkingDays);
        payroll.setPresentDays(presentDays);
        payroll.setAbsentDays(absentDays);

        // Save salary components

        payroll.setBasicSalary(basic);
        payroll.setAllowances(hra.add(allowance));
        payroll.setGrossSalary(grossSalary);

        // Save all deductions

        payroll.setAbsentDeduction(absentDeduction);
        payroll.setDeductions(deductions);

        payroll.setPf(pf);
        payroll.setEsi(esi);

        // Save final salary

        payroll.setNetSalary(netSalary);
        payroll.setCalculatedAt(LocalDateTime.now());

        // Save payroll in MySQL

        return payrollRepository.save(payroll);
    }

    // Get Employee Payroll History

    public List<Payroll> getPayrollHistory(Long employeeId) {

        return payrollRepository.findByEmployeeId(employeeId);
    }
}
