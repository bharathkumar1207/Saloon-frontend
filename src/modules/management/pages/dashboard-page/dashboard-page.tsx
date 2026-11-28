import { useEffect, useMemo, useState, type ReactNode } from "react";
import { Link } from "react-router-dom";
import * as billsApi from "../../../../apis/bills-api";
import * as appointmentsApi from "../../../../apis/appointments-api";
import * as expensesApi from "../../../../apis/expenses-api";
import * as customersApi from "../../../../apis/customers-api";
import * as employeesApi from "../../../../apis/employees-api";
import * as servicesApi from "../../../../apis/services-api";
import { managementRoutes } from "../../../../setup/routes";
import { useAuth } from "../../auth/auth-context";
import { ButtonLink } from "../../../../shared/components/button/button";
import { StatCard } from "../../../../shared/components/stat-card/stat-card";
import { StatusBadge } from "../../../../shared/components/status-badge/status-badge";
import { appointmentStatusTone, paymentStatusTone } from "../../../../shared/lib/status-tone";
import { formatDateTime } from "../../../../shared/lib/format-date";
import {
  BillingIcon as RevenueIcon,
  BillsIcon,
  ExpensesIcon,
  DashboardIcon,
  PlusIcon,
  AppointmentsIcon,
} from "../../../../shared/components/icons/icons";
import { RevenueChart, type DailyRevenue } from "./revenue-chart";
import { RankedBars, type RankedBarRow } from "./ranked-bars";
import { istHour } from "../../../../shared/lib/time-zone";
import { dayKey, formatCurrency, formatTime, startOfDay, startOfMonth } from "./dashboard-format";

const TREND_DAYS = 14;
const TOP_STAFF = 5;

const PAYMENT_LABELS: Record<billsApi.PaymentMethod, string> = {
  cash: "Cash",
  upi: "UPI",
  card: "Card",
  other: "Other",
};

type DashboardData = {
  bills: billsApi.Bill[];
  billStats: billsApi.BillStats;
  expenseStats: expensesApi.ExpenseStats;
  appointments: appointmentsApi.Appointment[];
  appointmentStats: appointmentsApi.AppointmentStats;
  customerStats: customersApi.CustomerStats;
  staffRevenue: billsApi.EmployeeRevenue[];
  employees: employeesApi.Employee[];
  services: servicesApi.Service[];
};

function greetingFor(hour: number): string {
  if (hour < 12) return "Good morning";
  if (hour < 17) return "Good afternoon";
  return "Good evening";
}

function Panel({
  title,
  subtitle,
  action,
  className = "",
  children,
}: {
  title: string;
  subtitle?: string;
  action?: ReactNode;
  className?: string;
  children: ReactNode;
}) {
  return (
    <section className={`border border-border bg-surface p-5 sm:p-6 ${className}`}>
      <div className="flex items-start justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-ink-900">{title}</h2>
          {subtitle ? <p className="mt-0.5 text-xs text-ink-500">{subtitle}</p> : null}
        </div>
        {action}
      </div>
      <div className="mt-5">{children}</div>
    </section>
  );
}

function PanelLink({ to, children }: { to: string; children: ReactNode }) {
  return (
    <Link to={to} className="shrink-0 text-xs font-semibold text-ink-900 underline-offset-4 hover:underline">
      {children} →
    </Link>
  );
}

function EmptyNote({ children }: { children: ReactNode }) {
  return <p className="rounded-lg border border-dashed border-ink-200 px-4 py-8 text-center text-sm text-ink-500">{children}</p>;
}

export function DashboardPage() {
  const { user } = useAuth();
  const [data, setData] = useState<DashboardData | null>(null);
  const [hasError, setHasError] = useState(false);

  useEffect(() => {
    const now = new Date();
    Promise.all([
      billsApi.listBills(),
      billsApi.getBillStats(),
      expensesApi.getExpenseStats(),
      appointmentsApi.listAppointments(),
      appointmentsApi.getAppointmentStats(),
      customersApi.getCustomerStats(),
      billsApi.getRevenueByEmployee({ from: startOfMonth(now).toISOString(), to: now.toISOString() }),
      employeesApi.listEmployees(true),
      servicesApi.listServices(true),
    ])
      .then(
        ([bills, billStats, expenseStats, appointments, appointmentStats, customerStats, staffRevenue, employees, services]) =>
          setData({
            bills,
            billStats,
            expenseStats,
            appointments,
            appointmentStats,
            customerStats,
            staffRevenue,
            employees,
            services,
          }),
      )
      .catch(() => setHasError(true));
  }, []);

  const view = useMemo(() => {
    if (!data) return null;
    const now = new Date();
    const today = startOfDay(now);
    const todayKey = dayKey(now);
    const monthStart = startOfMonth(now);

    const days: DailyRevenue[] = Array.from({ length: TREND_DAYS }, (_, index) => {
      const date = new Date(today.getTime() - (TREND_DAYS - 1 - index) * 24 * 60 * 60 * 1000);
      return { key: dayKey(date), date, total: 0, count: 0 };
    });
    const dayByKey = new Map(days.map((day) => [day.key, day]));
    const paymentTotals = new Map<billsApi.PaymentMethod, number>();

    for (const bill of data.bills) {
      const created = new Date(bill.created_at);
      const day = dayByKey.get(dayKey(created));
      if (day) {
        day.total += Number(bill.total);
        day.count += 1;
      }
      if (created >= monthStart) {
        paymentTotals.set(bill.payment_method, (paymentTotals.get(bill.payment_method) ?? 0) + Number(bill.total));
      }
    }

    const paymentRows: RankedBarRow[] = [...paymentTotals.entries()]
      .filter(([, value]) => value > 0)
      .map(([method, value]) => ({ key: method, label: PAYMENT_LABELS[method], value }));

    const staffSorted = data.staffRevenue
      .map((row) => ({ ...row, revenue: Number(row.total_revenue), services: Number(row.services_count) }))
      .filter((row) => row.revenue > 0)
      .sort((a, b) => b.revenue - a.revenue);
    const staffRows: RankedBarRow[] = staffSorted.slice(0, TOP_STAFF).map((row) => ({
      key: row.employee_id,
      label: row.employee_name,
      value: row.revenue,
      detail: `${row.services} service${row.services === 1 ? "" : "s"}`,
    }));
    const otherStaff = staffSorted.slice(TOP_STAFF);
    if (otherStaff.length > 0) {
      staffRows.push({
        key: "others",
        label: `Others (${otherStaff.length})`,
        value: otherStaff.reduce((sum, row) => sum + row.revenue, 0),
      });
    }

    const employeeNames = new Map(data.employees.map((employee) => [employee.id, employee.name]));
    const serviceNames = new Map(data.services.map((service) => [service.id, service.name]));
    const todaysAppointments = data.appointments
      .filter((appointment) => dayKey(new Date(appointment.appointment_date)) === todayKey)
      .sort((a, b) => new Date(a.appointment_date).getTime() - new Date(b.appointment_date).getTime())
      .map((appointment) => ({
        ...appointment,
        serviceSummary:
          appointment.services
            .map((line) => (line.service_id ? serviceNames.get(line.service_id) : line.requested_service))
            .filter(Boolean)
            .join(", ") || "No services listed",
        employeeName: appointment.employee_id ? employeeNames.get(appointment.employee_id) ?? null : null,
      }));

    const recentBills = [...data.bills]
      .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
      .slice(0, 6);

    return {
      days,
      trendTotal: days.reduce((sum, day) => sum + day.total, 0),
      paymentRows,
      staffRows,
      todaysAppointments,
      recentBills,
      netThisMonth: data.billStats.month.total - data.expenseStats.month.total,
    };
  }, [data]);

  const hour = istHour(new Date());
  const header = (
    <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
      <div>
        <h1 className="text-2xl font-semibold tracking-tight text-ink-900 sm:text-[1.7rem]">
          {greetingFor(hour)}, {user?.name?.split(" ")[0]}
        </h1>
        <p className="mt-1 text-sm text-ink-500">Here's how the salon is doing today.</p>
      </div>
      <div className="flex flex-wrap gap-2">
        <ButtonLink to={managementRoutes.billing} variant="primary" className="gap-1.5">
          <PlusIcon className="h-4 w-4" /> New Bill
        </ButtonLink>
        <ButtonLink to={managementRoutes.appointments} variant="outline" className="gap-1.5">
          <AppointmentsIcon className="h-4 w-4" /> Appointments
        </ButtonLink>
      </div>
    </div>
  );

  if (hasError) {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <EmptyNote>Couldn't load the dashboard right now. Refresh the page to try again.</EmptyNote>
      </div>
    );
  }

  if (!data || !view) {
    return (
      <div className="flex flex-col gap-6">
        {header}
        <div className="grid animate-pulse gap-4 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-32 rounded-xl bg-ink-100" />
          ))}
        </div>
        <div className="h-80 animate-pulse rounded-xl bg-ink-100" />
      </div>
    );
  }

  const { billStats, expenseStats, appointmentStats, customerStats } = data;

  return (
    <div className="flex flex-col gap-6">
      {header}

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard
          label="Today's revenue"
          value={formatCurrency(billStats.today.total)}
          caption={`${billStats.today.count} bill${billStats.today.count === 1 ? "" : "s"} today`}
          icon={<RevenueIcon />}
        />
        <StatCard
          label="Revenue this month"
          value={formatCurrency(billStats.month.total)}
          caption={`${billStats.month.count} bill${billStats.month.count === 1 ? "" : "s"}`}
          icon={<BillsIcon />}
        />
        <StatCard
          label="Expenses this month"
          value={formatCurrency(expenseStats.month.total)}
          caption={`${expenseStats.month.count} entr${expenseStats.month.count === 1 ? "y" : "ies"}`}
          icon={<ExpensesIcon />}
        />
        <StatCard
          label="Net this month"
          value={formatCurrency(view.netThisMonth)}
          caption="Revenue minus expenses"
          icon={<DashboardIcon />}
        />
      </div>

      <div className="grid grid-cols-2 border border-border bg-surface lg:grid-cols-4">
        {[
          { label: "Appointments today", value: appointmentStats.today },
          { label: "Upcoming appointments", value: appointmentStats.upcoming },
          { label: "Total customers", value: customerStats.total },
          { label: "New customers this month", value: customerStats.month },
        ].map((item, index) => (
          <div
            key={item.label}
            className={`px-5 py-4 ${index % 2 === 1 ? "border-l border-border" : ""} ${
              index >= 2 ? "border-t border-border lg:border-t-0" : ""
            } ${index === 2 ? "lg:border-l" : ""}`}
          >
            <p className="text-2xl font-semibold text-ink-900">{item.value}</p>
            <p className="mt-0.5 text-xs text-ink-500">{item.label}</p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel
          title={`Revenue - last ${TREND_DAYS} days`}
          subtitle="Daily total of all bills"
          className="xl:col-span-2"
          action={
            <div className="text-right">
              <p className="text-xl font-semibold text-ink-900">{formatCurrency(view.trendTotal)}</p>
              <p className="text-[11px] text-ink-500">{TREND_DAYS}-day total</p>
            </div>
          }
        >
          <RevenueChart days={view.days} />
        </Panel>

        <Panel title="Payment methods" subtitle="Share of this month's revenue">
          {view.paymentRows.length > 0 ? (
            <RankedBars rows={view.paymentRows} formatValue={formatCurrency} />
          ) : (
            <EmptyNote>No bills yet this month.</EmptyNote>
          )}
        </Panel>
      </div>

      <div className="grid grid-cols-1 gap-6 xl:grid-cols-3">
        <Panel
          title="Today's schedule"
          subtitle={`${view.todaysAppointments.length} appointment${view.todaysAppointments.length === 1 ? "" : "s"}`}
          className="xl:col-span-2"
          action={<PanelLink to={managementRoutes.appointments}>All appointments</PanelLink>}
        >
          {view.todaysAppointments.length > 0 ? (
            <ul className="-my-3 divide-y divide-ink-100">
              {view.todaysAppointments.map((appointment) => (
                <li key={appointment.id} className="flex items-center gap-4 py-3.5">
                  <p className="w-[4.5rem] shrink-0 text-sm font-semibold whitespace-nowrap text-ink-900 tabular-nums">
                    {formatTime(appointment.appointment_date)}
                  </p>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink-900">{appointment.customer_name}</p>
                    <p className="truncate text-xs text-ink-500">
                      {appointment.serviceSummary}
                      {" · "}
                      {appointment.employeeName ?? "Unassigned"}
                      {" · "}
                      {appointment.location_type === "home_service" ? "At home" : "In studio"}
                    </p>
                  </div>
                  <StatusBadge tone={appointmentStatusTone(appointment.status)}>
                    {appointment.status.replace("_", " ")}
                  </StatusBadge>
                </li>
              ))}
            </ul>
          ) : (
            <EmptyNote>No appointments scheduled for today.</EmptyNote>
          )}
        </Panel>

        <Panel title="Top staff" subtitle="Revenue from services this month">
          {view.staffRows.length > 0 ? (
            <RankedBars rows={view.staffRows} formatValue={formatCurrency} />
          ) : (
            <EmptyNote>No services billed yet this month.</EmptyNote>
          )}
        </Panel>
      </div>

      <Panel
        title="Recent bills"
        subtitle="Latest transactions"
        action={<PanelLink to={managementRoutes.bills}>All bills</PanelLink>}
      >
        {view.recentBills.length > 0 ? (
          <div className="-mx-5 overflow-x-auto sm:-mx-6">
            <table className="w-full min-w-[640px] text-sm">
              <thead>
                <tr className="text-left">
                  <th className="px-5 py-2.5 sm:px-6">Bill</th>
                  <th className="px-3 py-2.5">Customer</th>
                  <th className="px-3 py-2.5">Date</th>
                  <th className="px-3 py-2.5">Payment</th>
                  <th className="px-5 py-2.5 text-right sm:px-6">Total</th>
                </tr>
              </thead>
              <tbody>
                {view.recentBills.map((bill) => (
                  <tr key={bill.id} className="border-t border-ink-100">
                    <td className="px-5 py-3 sm:px-6">
                      <Link
                        to={managementRoutes.billDetail(bill.id)}
                        className="font-medium text-ink-900 underline-offset-4 hover:underline"
                      >
                        {bill.bill_number}
                      </Link>
                    </td>
                    <td className="px-3 py-3 text-ink-700">{bill.customer_name || "Walk-in"}</td>
                    <td className="px-3 py-3 whitespace-nowrap text-ink-500">{formatDateTime(bill.created_at)}</td>
                    <td className="px-3 py-3">
                      <div className="flex items-center gap-2">
                        <span className="text-ink-700">{PAYMENT_LABELS[bill.payment_method]}</span>
                        <StatusBadge tone={paymentStatusTone(bill.payment_status)}>{bill.payment_status}</StatusBadge>
                      </div>
                    </td>
                    <td className="px-5 py-3 text-right font-semibold text-ink-900 tabular-nums sm:px-6">
                      {formatCurrency(Number(bill.total))}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : (
          <EmptyNote>No bills yet.</EmptyNote>
        )}
      </Panel>
    </div>
  );
}
