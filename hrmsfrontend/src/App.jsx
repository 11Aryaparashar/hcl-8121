
import React, { useEffect, useState } from 'react';
import {
  Routes, Route, Navigate, useNavigate, NavLink
} from 'react-router-dom';
import {
  CalendarDays, Clock3, Wallet, LogOut, ArrowRight, Leaf,
  ShieldCheck, Download, RefreshCw, UserRound, CheckCircle2,
  IndianRupee
} from 'lucide-react';
import { api, normalizeEmployee, money } from './api/client';

function Brand() {
  return (
    <div className="brand">
      <div className="brand-mark"><Leaf size={21} /></div>
      <div>
        <b>Hearth HRMS</b>
        <small>Employee workspace</small>
      </div>
    </div>
  );
}

function Shell({ employee, children, logout }) {
  return (
    <>
      <header className="topbar">
        <Brand />
        <nav>
          <NavLink to="/app">Overview</NavLink>
          <a href="#attendance">Attendance</a>
          <a href="#payroll">Payroll</a>
        </nav>
        <div className="user-menu">
          <span className="avatar">
            {(employee?.empName || 'E').slice(0, 1).toUpperCase()}
          </span>
          <span className="user-name">{employee?.empName}</span>
          <button className="icon-btn" onClick={logout} title="Log out">
            <LogOut size={18} />
          </button>
        </div>
      </header>
      {children}
    </>
  );
}

function Auth({ mode, onAuth }) {
  const [form, setForm] = useState({
    empName: '',
    email: '',
    designation: '',
    stack: '',
    password: ''
  });

  const [busy, setBusy] = useState(false);
  const [msg, setMsg] = useState('');
  const navigate = useNavigate();

  const change = e =>
    setForm({ ...form, [e.target.name]: e.target.value });

  async function submit(e) {
    e.preventDefault();
    setBusy(true);
    setMsg('');

    try {
      if (mode === 'register') {
        const result = await api.register(form);
        setMsg(
          typeof result === 'string'
            ? result
            : 'Registration saved. You can now sign in.'
        );
        navigate('/login');
      } else {
        const employee = await api.login(form.email, form.password);

        if (!employee.empId) {
        throw new Error('Login failed: no employee ID returned.');
        }

        onAuth(employee);
        navigate('/app');
      }
    } catch (err) {
      setMsg(
        err.message ||
        'Unable to complete request. Check backend and endpoint configuration.'
      );
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="auth-wrap">
      <section className="auth-story">
        <Brand />

        <div className="story-copy">
          <span className="eyebrow">A calmer way to work</span>
          <h1>Your workday,<br />beautifully in order.</h1>
          <p>
            One secure space for attendance, monthly pay and the details
            that keep your work life moving.
          </p>

          <div className="story-points">
            <span><ShieldCheck /> Employee-first workspace</span>
            <span><Clock3 /> Clear attendance records</span>
            <span><Wallet /> Transparent monthly pay</span>
          </div>
        </div>

        <small className="copyright">
          HEARTH HRMS · EMPLOYEE PORTAL
        </small>
      </section>

      <section className="auth-panel">
        <div className="auth-card">
          <span className="eyebrow">
            {mode === 'register' ? 'GET STARTED' : 'WELCOME BACK'}
          </span>

          <h2>
            {mode === 'register'
              ? 'Create your account'
              : 'Sign in to your workspace'}
          </h2>

          <p className="muted">
            {mode === 'register'
              ? 'Register with your employee details.'
              : 'Use the email and password registered with HR.'}
          </p>

          <form onSubmit={submit}>
            {mode === 'register' && (
              <>
                <label>
                  Full name
                  <input
                    name="empName"
                    value={form.empName}
                    onChange={change}
                    required
                    placeholder="Your full name"
                  />
                </label>

                <label>
                  Designation
                  <input
                    name="designation"
                    value={form.designation}
                    onChange={change}
                    required
                    placeholder="e.g. Software Engineer"
                  />
                </label>

                <label>
                  Technology stack
                  <input
                    name="stack"
                    value={form.stack}
                    onChange={change}
                    required
                    placeholder="e.g. Java, React"
                  />
                </label>
              </>
            )}

            <label>
              Work email
              <input
                type="email"
                name="email"
                value={form.email}
                onChange={change}
                required
                placeholder="you@company.com"
              />
            </label>

            <label>
              Password
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={change}
                required
                placeholder="Enter password"
                autoComplete={
                  mode === 'register'
                    ? 'new-password'
                    : 'current-password'
                }
              />
            </label>

            <button className="btn primary wide" disabled={busy}>
              {busy
                ? 'Please wait…'
                : mode === 'register'
                  ? 'Create account'
                  : 'Sign in'}
              <ArrowRight size={17} />
            </button>
          </form>

          {msg && <div className="notice">{msg}</div>}

          <p className="switch-auth">
            {mode === 'register'
              ? 'Already registered?'
              : 'New employee?'}
            {' '}
            <button
              onClick={() =>
                navigate(mode === 'register' ? '/login' : '/register')
              }
            >
              {mode === 'register' ? 'Sign in' : 'Create account'}
            </button>
          </p>
        </div>
      </section>
    </div>
  );
}

function AppHome({ employee, logout }) {
  const [tab, setTab] = useState('attendance');
  const [date, setDate] = useState(new Date());
  const [records, setRecords] = useState([]);
  const [summary, setSummary] = useState(null);
  const [payroll, setPayroll] = useState([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState('');
  const [workingDays, setWorkingDays] = useState(26);

  const month = date.getMonth() + 1;
  const year = date.getFullYear();

  const load = async () => {
    setBusy(true);
    setMessage('');

    try {
      const [a, s, p] = await Promise.allSettled([
        api.attendanceList(employee.empId),
        api.monthlyAttendance(employee.empId, month, year),
        api.payrollHistory(employee.empId)
      ]);

      if (a.status === 'fulfilled') {
        setRecords(Array.isArray(a.value) ? a.value : []);
      } else {
        setMessage(`Attendance list: ${a.reason.message}.`);
      }

      if (s.status === 'fulfilled') setSummary(s.value);

      if (p.status === 'fulfilled') {
        setPayroll(Array.isArray(p.value) ? p.value : []);
      }
    } finally {
      setBusy(false);
    }
  };

  useEffect(() => {
    load().catch(e => setMessage(e.message));
  }, [employee.empId, month, year]);

  const now = new Date();
const today = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}-${String(now.getDate()).padStart(2, '0')}`;

  const todayRow = records.find(
    r =>
      String(r.attendancedate ?? r.attendanceDate ?? '').slice(0, 10) === today
  );

  const monthName = date.toLocaleString('en-IN', { month: 'long' });

  const monthRows = records.filter(r => {
    const d = String(
      r.attendancedate ?? r.attendanceDate ?? ''
    ).slice(0, 10);

    return d.startsWith(
      `${year}-${String(month).padStart(2, '0')}`
    );
  });

  async function punch(kind) {
    setBusy(true);
    setMessage('');

    try {
      const result =
        kind === 'in'
          ? await api.checkIn(employee.empId)
          : await api.checkOut(employee.empId);

      setMessage(
        typeof result === 'string'
          ? result
          : `Check-${kind} recorded successfully.`
      );

      await load();
    } catch (e) {
      setMessage(e.message);
    } finally {
      setBusy(false);
    }
  }

  async function runPayroll() {
    setBusy(true);
    setMessage('');

    try {
      await api.calculatePayroll(
        employee.empId,
        month,
        year,
        Number(workingDays)
      );

      await load();
      setTab('payroll');
      setMessage('Payroll calculated and saved.');
    } catch (e) {
      setMessage(e.message);
    } finally {
      setBusy(false);
    }
  }

  const selectedPayroll = payroll.find(
    p => Number(p.month) === month && Number(p.year) === year
  );

  const field = (obj, ...keys) => {
    for (const k of keys) {
      if (obj?.[k] !== undefined && obj[k] !== null) {
        return obj[k];
      }
    }
    return 0;
  };

  function printReceipt() {
    window.print();
  }

  return (
    <Shell employee={employee} logout={logout}>
      <main className="page">
        <section className="welcome">
          <div>
            <span className="eyebrow">
              EMPLOYEE OVERVIEW · {monthName.toUpperCase()} {year}
            </span>
            <h1>
              Good to see you, {employee.empName.split(' ')[0]}.
            </h1>
            <p>
              Your attendance and monthly earnings, together in one place.
            </p>
          </div>

          <div className="date-chip">
            <CalendarDays />
            <span>
              {new Date().toLocaleDateString('en-IN', {
                weekday: 'short',
                day: '2-digit',
                month: 'short',
                year: 'numeric'
              })}
            </span>
          </div>
        </section>

        <section className="profile-strip">
          <div className="profile-icon"><UserRound /></div>
          <div>
            <b>{employee.empName}</b>
            <span>
              {employee.designation} · Employee ID {employee.empId}
            </span>
          </div>
          <span className="verified">
            <CheckCircle2 size={15} /> Account active
          </span>
        </section>

        <section className="stat-grid">
          <article className="stat">
            <span>Present days · {monthName}</span>
            <b>{field(summary, 'presentDays', 'present_days')}</b>
            <small>From attendance service</small>
          </article>

          <article className="stat">
            <span>Attendance entries</span>
            <b>{monthRows.length}</b>
            <small>Daily check-in records</small>
          </article>

          <article className="stat">
            <span>Monthly net pay</span>
            <b>{money(field(selectedPayroll, 'netSalary', 'net_salary'))}</b>
            <small>
              {selectedPayroll
                ? 'Latest saved payroll'
                : 'Not calculated yet'}
            </small>
          </article>

          <article className="stat">
            <span>Check-out status today</span>
            <b className="status-value">
              {todayRow?.outTime || todayRow?.out_time
                ? 'Complete'
                : todayRow
                  ? 'Pending'
                  : 'Not started'}
            </b>
            <small>Live attendance status</small>
          </article>
        </section>

        <div className="tabs">
          <button
            className={tab === 'attendance' ? 'selected' : ''}
            onClick={() => setTab('attendance')}
          >
            <Clock3 size={17} /> Attendance
          </button>

          <button
            className={tab === 'payroll' ? 'selected' : ''}
            onClick={() => setTab('payroll')}
          >
            <Wallet size={17} /> Payroll & payslip
          </button>

          <button
            className="refresh"
            onClick={() => load()}
            disabled={busy}
          >
            <RefreshCw size={16} /> Refresh
          </button>
        </div>

        {message && <div className="notice">{message}</div>}

        {tab === 'attendance' ? (
          <>
            <section className="panel">
              <div className="panel-head">
                <div>
                  <span className="eyebrow">TODAY'S TIME LOG</span>
                  <h2>Daily attendance</h2>
                  <p>
                    Mark your start and end time. Times are stored by the backend.
                  </p>
                </div>

                <span className="pill">
                  {todayRow
                    ? todayRow.outTime || todayRow.out_time
                      ? 'Completed'
                      : 'Checked in'
                    : 'Not checked in'}
                </span>
              </div>

              <div className="punch-grid">
                <div className="time-box">
                  <small>CHECK IN</small>
                  <strong>
                    {todayRow?.inTime || todayRow?.in_time
                      ? new Date(
                          todayRow.inTime || todayRow.in_time
                        ).toLocaleTimeString('en-IN')
                      : '— : —'}
                  </strong>
                  <span>
                    {todayRow ? 'Recorded' : 'No check-in yet'}
                  </span>
                </div>

                <div className="time-box">
                  <small>CHECK OUT</small>
                  <strong>
                    {todayRow?.outTime || todayRow?.out_time
                      ? new Date(
                          todayRow.outTime || todayRow.out_time
                        ).toLocaleTimeString('en-IN')
                      : '— : —'}
                  </strong>
                  <span>
                    {todayRow?.outTime || todayRow?.out_time
                      ? 'Recorded'
                      : 'Awaiting check-out'}
                  </span>
                </div>
              </div>

              <div className="punch-actions">
                <button
                  className="btn primary"
                  disabled={busy || !!todayRow}
                  onClick={() => punch('in')}
                >
                  <Clock3 size={17} /> Mark IN
                </button>

                <button
                  className="btn secondary"
                  disabled={
                    busy ||
                    !todayRow ||
                    !!(todayRow.outTime || todayRow.out_time)
                  }
                  onClick={() => punch('out')}
                >
                  Mark OUT <ArrowRight size={17} />
                </button>
              </div>
            </section>

            <section className="panel">
              <div className="panel-head">
                <div>
                  <span className="eyebrow">MONTHLY RECORD</span>
                  <h2>Attendance history</h2>
                  <p>Daily attendance entries for the selected month.</p>
                </div>

                <input
                  className="month-input"
                  type="month"
                  value={`${year}-${String(month).padStart(2, '0')}`}
                  onChange={e => {
                    const [y, m] = e.target.value.split('-').map(Number);
                    setDate(new Date(y, m - 1, 1));
                  }}
                />
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Date</th>
                      <th>Check in</th>
                      <th>Check out</th>
                      <th>Hours / status</th>
                    </tr>
                  </thead>

                  <tbody>
                    {monthRows.length ? (
                      monthRows.map((r, i) => (
                        <tr key={r.attendanceId || r.attendanceid || i}>
                          <td>
                            {new Date(
                              r.attendancedate || r.attendanceDate
                            ).toLocaleDateString('en-IN')}
                          </td>

                          <td>
                            {r.inTime || r.in_time
                              ? new Date(
                                  r.inTime || r.in_time
                                ).toLocaleTimeString('en-IN')
                              : '—'}
                          </td>

                          <td>
                            {r.outTime || r.out_time
                              ? new Date(
                                  r.outTime || r.out_time
                                ).toLocaleTimeString('en-IN')
                              : '—'}
                          </td>

                          <td>
                            <span className="pill">
                              {r.outTime || r.out_time
                                ? 'Complete'
                                : 'Checked in'}
                            </span>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4" className="empty">
                          No attendance entries returned for this month.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        ) : (
          <>
            <section className="panel">
              <div className="panel-head">
                <div>
                  <span className="eyebrow">MONTHLY PAYROLL</span>
                  <h2>Your salary statement</h2>
                  <p>
                    Calculate payroll from attendance and view the saved salary receipt.
                  </p>
                </div>

                <input
                  className="month-input"
                  type="month"
                  value={`${year}-${String(month).padStart(2, '0')}`}
                  onChange={e => {
                    const [y, m] = e.target.value.split('-').map(Number);
                    setDate(new Date(y, m - 1, 1));
                  }}
                />
              </div>

              <div className="payroll-controls">
                <label>
                  Total working days
                  <input
                    type="number"
                    min="1"
                    max="31"
                    value={workingDays}
                    onChange={e => setWorkingDays(e.target.value)}
                  />
                </label>

                <button
                  className="btn primary"
                  onClick={runPayroll}
                  disabled={busy || !workingDays}
                >
                  <IndianRupee size={17} /> Calculate from attendance
                </button>
              </div>

              {selectedPayroll ? (
                <>
                  <div className="receipt" id="salary-receipt">
                    <div className="receipt-top">
                      <div>
                        <span className="eyebrow">HEARTH HRMS · PAYSLIP</span>
                        <h2>Salary receipt</h2>
                        <p>{monthName} {year}</p>
                      </div>

                      <div className="receipt-amount">
                        <small>NET PAY</small>
                        <b>
                          {money(
                            field(selectedPayroll, 'netSalary', 'net_salary')
                          )}
                        </b>
                      </div>
                    </div>

                    <div className="receipt-meta">
                      <span>
                        <small>EMPLOYEE</small>
                        <b>{employee.empName}</b>
                      </span>

                      <span>
                        <small>EMPLOYEE ID</small>
                        <b>{employee.empId}</b>
                      </span>

                      <span>
                        <small>DESIGNATION</small>
                        <b>{employee.designation}</b>
                      </span>

                      <span>
                        <small>WORKING DAYS</small>
                        <b>
                          {field(
                            selectedPayroll,
                            'totalWorkingDays',
                            'total_working_days'
                          ) || workingDays}
                        </b>
                      </span>

                      <span>
                        <small>PRESENT DAYS</small>
                        <b>
                          {field(selectedPayroll, 'presentDays', 'present_days')}
                        </b>
                      </span>

                      <span>
                        <small>ABSENT DAYS</small>
                        <b>
                          {field(selectedPayroll, 'absentDays', 'absent_days')}
                        </b>
                      </span>
                    </div>

                    <div className="receipt-columns">
                      <div>
                        <h3>Earnings</h3>

                        <p>
                          <span>Basic salary</span>
                          <b>
                            {money(
                              field(selectedPayroll, 'basicSalary', 'basic_salary')
                            )}
                          </b>
                        </p>

                        <p>
                          <span>Allowances</span>
                          <b>{money(field(selectedPayroll, 'allowances'))}</b>
                        </p>

                        <p className="total">
                          <span>Gross salary</span>
                          <b>
                            {money(
                              field(selectedPayroll, 'grossSalary', 'gross_salary')
                            )}
                          </b>
                        </p>
                      </div>

                      <div>
                        <h3>Deductions</h3>

                        <p>
                          <span>Absent / holiday deduction</span>
                          <b>
                            {money(
                              field(
                                selectedPayroll,
                                'absentDeduction',
                                'absent_deduction'
                              )
                            )}
                          </b>
                        </p>

                        <p>
                          <span>Provident Fund (PF)</span>
                          <b>{money(field(selectedPayroll, 'pf'))}</b>
                        </p>

                        <p>
                          <span>ESI</span>
                          <b>{money(field(selectedPayroll, 'esi'))}</b>
                        </p>

                        <p className="total">
                          <span>Total deductions</span>
                          <b>
                            {money(
                              field(
                                selectedPayroll,
                                'deductions',
                                'totalDeductions',
                                'total_deductions'
                              )
                            )}
                          </b>
                        </p>
                      </div>
                    </div>

                    <div className="net-line">
                      <span>Net salary payable</span>
                      <strong>
                        {money(
                          field(selectedPayroll, 'netSalary', 'net_salary')
                        )}
                      </strong>
                    </div>

                    <small className="receipt-foot">
                      Generated from saved HRMS payroll records. Statutory
                      deductions and holiday rules depend on the payroll
                      configuration.
                    </small>
                  </div>

                  <button
                    className="btn secondary print-btn"
                    onClick={printReceipt}
                  >
                    <Download size={17} /> Print / Save payslip as PDF
                  </button>
                </>
              ) : (
                <div className="empty">
                  No payroll receipt found for this employee yet.
                  Calculate payroll for the selected month.
                </div>
              )}
            </section>

            <section className="panel">
              <div className="panel-head">
                <div>
                  <span className="eyebrow">PREVIOUS PAYSLIPS</span>
                  <h2>Payroll history</h2>
                </div>
              </div>

              <div className="table-wrap">
                <table>
                  <thead>
                    <tr>
                      <th>Month</th>
                      <th>Gross salary</th>
                      <th>Deductions</th>
                      <th>Net salary</th>
                    </tr>
                  </thead>

                  <tbody>
                    {payroll.length ? (
                      payroll.map((p, i) => (
                        <tr key={p.id || i}>
                          <td>
                            {new Date(
                              Number(p.year),
                              Number(p.month) - 1,
                              1
                            ).toLocaleDateString('en-IN', {
                              month: 'long',
                              year: 'numeric'
                            })}
                          </td>

                          <td>
                            {money(field(p, 'grossSalary', 'gross_salary'))}
                          </td>

                          <td>
                            {money(
                              field(
                                p,
                                'deductions',
                                'totalDeductions',
                                'total_deductions'
                              )
                            )}
                          </td>

                          <td>
                            <b>{money(field(p, 'netSalary', 'net_salary'))}</b>
                          </td>
                        </tr>
                      ))
                    ) : (
                      <tr>
                        <td colSpan="4" className="empty">
                          No payroll history available.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </section>
          </>
        )}

        <footer className="footer">
          Hearth HRMS · Employee self-service portal
          <span>Secure access · Attendance · Payroll</span>
        </footer>
      </main>
    </Shell>
  );
}

export default function App() {
  const [employee, setEmployee] = useState(() => {
    try {
      return JSON.parse(sessionStorage.getItem('hrmsEmployee') || 'null');
    } catch {
      return null;
    }
  });

  const navigate = useNavigate();

  function auth(e) {
    setEmployee(e);
    sessionStorage.setItem('hrmsEmployee', JSON.stringify(e));
  }

  function logout() {
    sessionStorage.removeItem('hrmsEmployee');
    setEmployee(null);
    navigate('/login');
  }

  return (
    <Routes>
      <Route
        path="/"
        element={
          <Navigate
            to={employee ? '/app' : '/login'}
            replace
          />
        }
      />

      <Route
        path="/login"
        element={
          employee
            ? <Navigate to="/app" replace />
            : <Auth mode="login" onAuth={auth} />
        }
      />

      <Route
        path="/register"
        element={<Auth mode="register" onAuth={auth} />}
      />

      <Route
        path="/app"
        element={
          employee
            ? <AppHome employee={employee} logout={logout} />
            : <Navigate to="/login" replace />
        }
      />

      <Route
        path="*"
        element={<Navigate to="/" replace />}
      />
    </Routes>
  );
}