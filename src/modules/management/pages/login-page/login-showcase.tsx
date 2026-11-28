// Left panel of the login screen (laptop/desktop only): a stylised preview of
// the portal — revenue, today's appointments, a paid bill — so the page reads
// as the salon's management tool. All figures here are illustrative.

const bars = [38, 52, 44, 70, 58, 86, 64];
const days = ["M", "T", "W", "T", "F", "S", "S"];

const appointments = [
  { time: "10:30", name: "Ananya R.", service: "Hair spa", status: "Confirmed", tone: "info" },
  { time: "11:15", name: "Rahul V.", service: "Haircut & beard", status: "In chair", tone: "good" },
  { time: "12:00", name: "Meera N.", service: "Bridal trial", status: "Pending", tone: "warning" },
] as const;

const toneClasses: Record<(typeof appointments)[number]["tone"], string> = {
  info: "bg-sky-400/15 text-sky-200",
  good: "bg-emerald-400/15 text-emerald-200",
  warning: "bg-amber-400/15 text-amber-200",
};

const highlights = ["Billing & receipts", "Appointments", "Customers & staff", "Daily reports", "Auto backups"];

export function LoginShowcase() {
  return (
    <aside className="relative hidden overflow-hidden bg-ink-900 text-white lg:flex">
      {/* soft light + faint grid */}
      <div
        aria-hidden="true"
        className="absolute inset-0 opacity-[0.07]"
        style={{
          backgroundImage:
            "linear-gradient(to right, white 1px, transparent 1px), linear-gradient(to bottom, white 1px, transparent 1px)",
          backgroundSize: "56px 56px",
        }}
      />
      <div
        aria-hidden="true"
        className="absolute -top-40 -right-40 h-[36rem] w-[36rem] rounded-full bg-white/10 blur-3xl"
      />
      <div
        aria-hidden="true"
        className="absolute -bottom-48 -left-32 h-[30rem] w-[30rem] rounded-full bg-white/5 blur-3xl"
      />

      <div className="relative flex w-full flex-col justify-between gap-10 p-12 xl:p-16">
        <span className="self-start rounded-full border border-white/20 bg-white/5 px-4 py-1.5 text-xs font-medium tracking-wide text-white/80">
          Management portal
        </span>

        {/* portal preview */}
        <div className="relative mx-auto w-full max-w-xl">
          <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-6 shadow-2xl backdrop-blur-xl">
            <div className="flex items-start justify-between gap-4">
              <div>
                <p className="text-xs text-white/55">Today's revenue</p>
                <p className="mt-1 text-3xl font-semibold tracking-tight">₹18,450</p>
              </div>
              <span className="rounded-full bg-emerald-400/15 px-2.5 py-1 text-xs font-medium text-emerald-200">
                ↑ 12% vs last week
              </span>
            </div>
            <div className="mt-6 flex gap-3">
              {bars.map((height, index) => (
                <div key={index} className="flex flex-1 flex-col items-center gap-2">
                  <div className="flex h-28 w-full items-end">
                    <div
                      className={`w-full rounded-t-md ${index === bars.length - 2 ? "bg-white" : "bg-white/25"}`}
                      style={{ height: `${height}%` }}
                    />
                  </div>
                  <span className="text-[0.65rem] text-white/40">{days[index]}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="mt-4 grid gap-4 xl:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
            <div className="rounded-3xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-xl">
              <p className="text-xs font-medium text-white/55">Today's appointments</p>
              <ul className="mt-3 space-y-3">
                {appointments.map((appointment) => (
                  <li key={appointment.time} className="flex items-center gap-3">
                    <span className="w-10 shrink-0 text-xs text-white/45 tabular-nums">{appointment.time}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium">{appointment.name}</span>
                      <span className="block truncate text-xs text-white/45">{appointment.service}</span>
                    </span>
                    <span
                      className={`shrink-0 rounded-full px-2 py-0.5 text-[0.65rem] font-medium ${toneClasses[appointment.tone]}`}
                    >
                      {appointment.status}
                    </span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="hidden flex-col justify-between rounded-3xl border border-white/10 bg-white/[0.06] p-5 backdrop-blur-xl xl:flex">
              <div className="flex items-center justify-between">
                <p className="text-xs font-medium text-white/55">New bill</p>
                <span className="rounded-full bg-emerald-400/15 px-2 py-0.5 text-[0.65rem] font-medium text-emerald-200">
                  Paid
                </span>
              </div>
              <div>
                <p className="text-2xl font-semibold tracking-tight">₹1,299</p>
                <p className="mt-1 text-xs text-white/45">UPI · 2 services</p>
              </div>
              <div className="h-1.5 w-full overflow-hidden rounded-full bg-white/10">
                <div className="h-full w-full rounded-full bg-white/60" />
              </div>
            </div>
          </div>
        </div>

        <div>
          <p className="max-w-lg text-3xl leading-tight font-semibold tracking-tight xl:text-4xl">
            Your salon, organised.
          </p>
          <p className="mt-3 max-w-md text-sm text-white/60">
            Bills, bookings, customers and staff - every day's numbers in one secure place.
          </p>
          <ul className="mt-6 flex flex-wrap gap-2">
            {highlights.map((highlight) => (
              <li
                key={highlight}
                className="rounded-full border border-white/15 px-3 py-1 text-xs font-medium text-white/75"
              >
                {highlight}
              </li>
            ))}
          </ul>
        </div>
      </div>
    </aside>
  );
}
