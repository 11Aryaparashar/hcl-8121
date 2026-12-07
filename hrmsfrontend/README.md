# Hearth HRMS employee frontend

## Run
1. Open this folder in VS Code.
2. Run `npm install`.
3. Copy `.env.example` to `.env` and verify API base URLs / auth paths.
4. Run `npm run dev`.

## Backend integration assumptions
- Attendance service: `http://localhost:8081`
- Payroll service: `http://localhost:8083`
- Employee create: `POST /v1/user/api/addemp` (payload uses Java property names: `empName`, `designation`, `stack`, `email`, `password`; empId is database-generated).
- Check in: `POST /v1/user/api/attendance/markattendance` with `{ "employee": { "empId": 1001 }, "comment": "Present" }`.
- Check out: `POST /v1/user/api/attendance/checkout/{empId}`.
- Monthly attendance: `GET /v1/user/api/attendance/employee/{empId}/monthly?month=12&year=2026`.
- Payroll calculation: `POST http://localhost:8083/api/payroll/calculate-from-attendance?empId=1001&month=12&year=2026&totalWorkingDays=26`.
- Payroll history: `GET http://localhost:8083/api/payroll/history/{empId}`.

### Important backend endpoints to verify/add
The supplied frontend files used old `/v1/user/api/login` and `/v1/user/byEmail` endpoints. Those exact authentication routes were not confirmed from the backend source files supplied in this chat. This app keeps those paths configurable via `.env`; do not treat client-side session storage as secure authentication. Implement a server-side login that verifies a BCrypt password and returns an authenticated session/JWT before production use.

The attendance service code confirmed monthly summary, but a daily attendance list endpoint was not confirmed in the provided controller. The UI currently expects `GET /v1/user/api/attendance/employee/{empId}` to return an array of attendance entities. Add that endpoint or change `attendanceList` in `src/api/client.js` to your actual list endpoint.

Payroll fields expected: `basicSalary`, `allowances`, `grossSalary`, `absentDeduction`, `pf`, `esi`, `deductions`, `netSalary`, `month`, `year`, `presentDays`, `absentDays`, `totalWorkingDays`. If your history API returns a wrapper object, adjust `payrollHistory` normalization in `App.jsx`.

CORS: allow the Vite origin (normally `http://localhost:5173`) in both backend services, or access services through a configured API gateway. The browser cannot connect to MySQL directly: React calls Spring Boot APIs, and Spring Boot accesses MySQL.
