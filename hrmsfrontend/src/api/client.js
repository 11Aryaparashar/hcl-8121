const ATTENDANCE_API = import.meta.env.VITE_ATTENDANCE_API || 'http://localhost:8081';
const PAYROLL_API = import.meta.env.VITE_PAYROLL_API || 'http://localhost:8083';

async function request(url, options = {}) {
  let response;
  try {
    response = await fetch(url, {
      ...options,
      headers: {
        ...(options.body ? { 'Content-Type': 'application/json' } : {}),
        ...(options.headers || {}),
      },
    });
  } catch {
    throw new Error('Cannot reach the server. Check that the backend is running.');
  }

  const raw = await response.text();
  let data = raw;
  try { data = raw ? JSON.parse(raw) : null; } catch { /* plain text response */ }

  if (!response.ok) {
    const message =
      typeof data === 'string' && data
        ? data
        : data?.message || data?.error || `Request failed (${response.status})`;
    throw new Error(message);
  }
  return data;
}

const query = (params) => new URLSearchParams(params).toString();

export const api = {
  register: (employee) =>
    request(`${ATTENDANCE_API}${import.meta.env.VITE_REGISTER_PATH || '/v1/user/api/addemp'}`, {
      method: 'POST',
      body: JSON.stringify(employee),
    }),

  // Login returns the employee object (empId, empName, email, ...), so no second lookup is needed
  login: async (email, password) => {
    const emp = await request(
      `${ATTENDANCE_API}${import.meta.env.VITE_LOGIN_PATH || '/v1/user/api/login'}?${query({ email, password })}`,
      { method: 'POST' }
    );
    return normalizeEmployee(emp);
  },

  attendanceList: (empId) =>
    request(`${ATTENDANCE_API}/v1/user/api/attendance/employee/${empId}`),

  monthlyAttendance: (empId, month, year) =>
    request(`${ATTENDANCE_API}/v1/user/api/attendance/employee/${empId}/monthly?${query({ month, year })}`),

  checkIn: (empId) => {
    if (!empId) throw new Error('Employee ID missing. Please sign in again.');
    return request(`${ATTENDANCE_API}/v1/user/api/attendance/markattendance`, {
      method: 'POST',
      body: JSON.stringify({ employee: { empId: Number(empId) } }),
    });
  },

  checkOut: (empId) => {
    if (!empId) throw new Error('Employee ID missing. Please sign in again.');
    return request(`${ATTENDANCE_API}/v1/user/api/attendance/checkout/${empId}`, { method: 'POST' });
  },

  payrollHistory: (empId) => request(`${PAYROLL_API}/api/payroll/history/${empId}`),

  calculatePayroll: (empId, month, year, workingDays) =>
    request(
      `${PAYROLL_API}/api/payroll/calculate-from-attendance?${query({ empId, month, year, totalWorkingDays: workingDays })}`,
      { method: 'POST' }
    ),
};

export function normalizeEmployee(e = {}) {
  return {
    empId: e.empId ?? e.emp_id ?? e.employeeId ?? e.employee_id,
    empName: e.empName ?? e.emp_name ?? e.name ?? '',
    email: e.email ?? '',
    designation: e.designation ?? '',
    stack: e.stack ?? '',
  };
}

export const money = (v) =>
  new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(Number(v || 0));