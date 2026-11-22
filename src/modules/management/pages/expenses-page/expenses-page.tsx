import { useEffect, useState, type FormEvent } from "react";
import * as expensesApi from "../../../../apis/expenses-api";
import { ApiError } from "../../../../apis/api-client";
import { formatDateTime } from "../../../../shared/lib/format-date";
import { useDebouncedValue } from "../../../../shared/lib/use-debounced-value";
import { StatCard } from "../../../../shared/components/stat-card/stat-card";
import { Pagination } from "../../../../shared/components/pagination/pagination";
import { ExpensesIcon } from "../../../../shared/components/icons/icons";

const PAGE_SIZE = 20;

const inputClasses =
  "mt-1 w-full border border-border bg-surface px-3 py-2 text-sm text-foreground outline-none focus:border-primary";

const categories: expensesApi.ExpenseCategory[] = [
  "rent",
  "utilities",
  "supplies",
  "salary",
  "maintenance",
  "marketing",
  "other",
];

const emptyForm = {
  category: "other" as expensesApi.ExpenseCategory,
  description: "",
  amount: "",
  paidTo: "",
  paymentMethod: "cash" as expensesApi.Expense["payment_method"],
};

export function ExpensesPage() {
  const [expenses, setExpenses] = useState<expensesApi.Expense[]>([]);
  const [total, setTotal] = useState(0);
  const [isLoading, setIsLoading] = useState(true);
  const [stats, setStats] = useState<expensesApi.ExpenseStats | null>(null);
  const [form, setForm] = useState(emptyForm);
  const [error, setError] = useState<string | null>(null);
  const [isSubmitting, setIsSubmitting] = useState(false);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [categoryFilter, setCategoryFilter] = useState<"all" | expensesApi.ExpenseCategory>("all");
  const [page, setPage] = useState(1);

  function refreshStats() {
    expensesApi.getExpenseStats().then(setStats);
  }

  function refreshList() {
    setIsLoading(true);
    return expensesApi
      .listExpensesPaged({
        page,
        pageSize: PAGE_SIZE,
        search: debouncedSearch || undefined,
        category: categoryFilter === "all" ? undefined : categoryFilter,
      })
      .then((result) => {
        setExpenses(result.items);
        setTotal(result.total);
      })
      .finally(() => setIsLoading(false));
  }

  useEffect(() => {
    refreshStats();
  }, []);

  useEffect(() => {
    setPage(1);
  }, [debouncedSearch, categoryFilter]);

  useEffect(() => {
    refreshList();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [page, debouncedSearch, categoryFilter]);

  async function handleCreate(event: FormEvent) {
    event.preventDefault();
    setError(null);

    if (!form.description.trim() || !form.amount) {
      setError("Description and amount are required.");
      return;
    }

    setIsSubmitting(true);
    try {
      await expensesApi.createExpense({
        category: form.category,
        description: form.description.trim(),
        amount: Number(form.amount),
        paidTo: form.paidTo.trim() || null,
        paymentMethod: form.paymentMethod,
      });
      setForm(emptyForm);
      await refreshList();
      refreshStats();
    } catch (err) {
      setError(err instanceof ApiError ? err.message : "Failed to record expense.");
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleDelete(expense: expensesApi.Expense) {
    if (!confirm(`Delete this expense ("${expense.description}")?`)) return;
    await expensesApi.deleteExpense(expense.id);
    await refreshList();
    refreshStats();
  }

  return (
    <div className="grid gap-6 lg:grid-cols-[1fr_320px]">
      <div>
        <h1 className="text-2xl font-semibold text-foreground">Expenses</h1>

        {stats ? (
          <div className="mt-6 grid gap-4 sm:grid-cols-3">
            <StatCard
              label="Today"
              value={`₹${stats.today.total.toFixed(2)}`}
              icon={<ExpensesIcon />}
            />
            <StatCard
              label="This Month"
              value={`₹${stats.month.total.toFixed(2)}`}
              icon={<ExpensesIcon />}
            />
            <StatCard
              label="All Time"
              value={`₹${stats.allTime.total.toFixed(2)}`}
              icon={<ExpensesIcon />}
            />
          </div>
        ) : null}

        <div className="mt-6 flex flex-col gap-3 border border-border bg-surface p-4 sm:flex-row sm:flex-wrap sm:items-end">
          <label className="text-sm font-medium text-foreground sm:min-w-[200px] sm:flex-1">
            Search
            <input
              type="text"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder="Description or paid to"
              className={inputClasses}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Category
            <select
              value={categoryFilter}
              onChange={(event) => setCategoryFilter(event.target.value as typeof categoryFilter)}
              className={inputClasses}
            >
              <option value="all">All categories</option>
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="mt-3 overflow-x-auto border border-border bg-surface">
          <table className="w-full text-sm">
            <thead>
              <tr className="border-b border-border text-left text-muted">
                <th className="px-4 py-3 font-medium">Date</th>
                <th className="px-4 py-3 font-medium">Category</th>
                <th className="px-4 py-3 font-medium">Description</th>
                <th className="px-4 py-3 font-medium">Paid To</th>
                <th className="px-4 py-3 text-right font-medium">Amount</th>
                <th className="px-4 py-3 font-medium"></th>
              </tr>
            </thead>
            <tbody>
              {isLoading ? (
                <tr>
                  <td className="px-4 py-4 text-muted" colSpan={6}>
                    Loading…
                  </td>
                </tr>
              ) : expenses.length === 0 ? (
                <tr>
                  <td className="px-4 py-4 text-muted" colSpan={6}>
                    No expenses recorded yet.
                  </td>
                </tr>
              ) : (
                expenses.map((expense) => (
                  <tr key={expense.id} className="border-b border-border last:border-0">
                    <td className="px-4 py-3 text-muted">
                      {formatDateTime(expense.expense_date)}
                    </td>
                    <td className="px-4 py-3 text-muted capitalize">{expense.category}</td>
                    <td className="px-4 py-3 text-foreground">{expense.description}</td>
                    <td className="px-4 py-3 text-muted">{expense.paid_to ?? "—"}</td>
                    <td className="px-4 py-3 text-right font-medium text-foreground">
                      ₹{Number(expense.amount).toFixed(2)}
                    </td>
                    <td className="px-4 py-3 text-right">
                      <button
                        type="button"
                        onClick={() => handleDelete(expense)}
                        className="text-xs text-muted hover:text-red-600"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
        <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
      </div>

      <div className="h-fit border border-border bg-surface p-5">
        <h2 className="font-semibold text-foreground">Add Expense</h2>
        <form onSubmit={handleCreate} className="mt-4 flex flex-col gap-3">
          <label className="text-sm font-medium text-foreground">
            Category
            <select
              value={form.category}
              onChange={(event) =>
                setForm({ ...form, category: event.target.value as expensesApi.ExpenseCategory })
              }
              className={inputClasses}
            >
              {categories.map((category) => (
                <option key={category} value={category}>
                  {category}
                </option>
              ))}
            </select>
          </label>
          <label className="text-sm font-medium text-foreground">
            Description
            <input
              value={form.description}
              onChange={(event) => setForm({ ...form, description: event.target.value })}
              className={inputClasses}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Amount
            <input
              type="number"
              min={0}
              value={form.amount}
              onChange={(event) => setForm({ ...form, amount: event.target.value })}
              className={inputClasses}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Paid To (optional)
            <input
              value={form.paidTo}
              onChange={(event) => setForm({ ...form, paidTo: event.target.value })}
              className={inputClasses}
            />
          </label>
          <label className="text-sm font-medium text-foreground">
            Payment Method
            <select
              value={form.paymentMethod}
              onChange={(event) =>
                setForm({
                  ...form,
                  paymentMethod: event.target.value as expensesApi.Expense["payment_method"],
                })
              }
              className={inputClasses}
            >
              <option value="cash">Cash</option>
              <option value="card">Card</option>
              <option value="upi">UPI</option>
              <option value="other">Other</option>
            </select>
          </label>

          {error ? <p className="text-sm text-red-600">{error}</p> : null}

          <button
            type="submit"
            disabled={isSubmitting}
            className="btn-premium bg-primary text-surface hover:bg-primary-600 disabled:opacity-60"
          >
            {isSubmitting ? "Saving…" : "Add Expense"}
          </button>
        </form>
      </div>
    </div>
  );
}
