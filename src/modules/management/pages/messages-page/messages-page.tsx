import { useCallback, useEffect, useState } from "react";
import * as contactMessagesApi from "../../../../apis/contact-messages-api";
import { ApiError } from "../../../../apis/api-client";
import { useAuth } from "../../auth/auth-context";
import { useDebouncedValue } from "../../../../shared/lib/use-debounced-value";
import { APP_TIME_ZONE } from "../../../../shared/lib/time-zone";
import { formatDateTime } from "../../../../shared/lib/format-date";
import { initialsOf } from "../../../../shared/lib/initials";
import { StatCard } from "../../../../shared/components/stat-card/stat-card";
import { StatusBadge } from "../../../../shared/components/status-badge/status-badge";
import { Pagination } from "../../../../shared/components/pagination/pagination";
import { Modal } from "../../../../shared/components/modal/modal";
import { useToast } from "../../../../shared/components/toast/toast-context";
import { MessagesIcon, EyeIcon, TrashIcon, SearchIcon } from "../../../../shared/components/icons/icons";
import { notifyContactMessagesChanged } from "./messages-events";

const PAGE_SIZE = 20;
// New messages arrive from the public site at any time — keep the inbox
// current while it's open without the user having to reload.
const POLL_INTERVAL_MS = 60_000;

type StatusFilter = "all" | "unread" | "read";

const statusFilters: { value: StatusFilter; label: string }[] = [
  { value: "all", label: "All" },
  { value: "unread", label: "Unread" },
  { value: "read", label: "Read" },
];

function relativeTime(iso: string): string {
  const then = new Date(iso);
  const minutes = Math.round((Date.now() - then.getTime()) / 60_000);
  if (minutes < 1) return "Just now";
  if (minutes < 60) return `${minutes} min ago`;
  const hours = Math.round(minutes / 60);
  if (hours < 24) return `${hours} h ago`;
  const days = Math.round(hours / 24);
  if (days === 1) return "Yesterday";
  if (days < 7) return `${days} days ago`;
  return then.toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric", timeZone: APP_TIME_ZONE });
}

// Stored as bare 10 digits — shown as "98765 43210" for readability.
function formatPhone(phone: string): string {
  return phone.replace(/^(\d{5})(\d{5})$/, "$1 $2");
}

function phoneLinks(phone: string): { tel: string; whatsapp: string } {
  return { tel: `tel:+91${phone}`, whatsapp: `https://wa.me/91${phone}` };
}

const iconButtonClasses =
  "inline-flex h-8 w-8 items-center justify-center rounded-lg text-ink-500 transition hover:bg-canvas hover:text-ink-900";

export function MessagesPage() {
  const toast = useToast();
  const { user } = useAuth();
  const isManager = user?.role === "manager";

  const [messages, setMessages] = useState<contactMessagesApi.ContactMessage[]>([]);
  const [total, setTotal] = useState(0);
  const [stats, setStats] = useState<contactMessagesApi.ContactMessageStats | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [loadFailed, setLoadFailed] = useState(false);

  const [search, setSearch] = useState("");
  const debouncedSearch = useDebouncedValue(search);
  const [status, setStatus] = useState<StatusFilter>("all");
  const [page, setPage] = useState(1);

  const [viewing, setViewing] = useState<contactMessagesApi.ContactMessage | null>(null);

  // Every setState here happens after the fetch resolves, so it's safe to
  // call straight from an effect; the first-load skeleton comes from
  // isLoading's initial true.
  const refresh = useCallback(
    () =>
      Promise.all([
        contactMessagesApi.listContactMessagesPaged({
          page,
          pageSize: PAGE_SIZE,
          search: debouncedSearch || undefined,
          status: status === "all" ? undefined : status,
        }),
        contactMessagesApi.getContactMessageStats(),
      ])
        .then(([result, nextStats]) => {
          setMessages(result.items);
          setTotal(result.total);
          setStats(nextStats);
          setLoadFailed(false);
        })
        .catch(() => setLoadFailed(true))
        .finally(() => setIsLoading(false)),
    [page, debouncedSearch, status],
  );

  useEffect(() => {
    refresh();
  }, [refresh]);

  useEffect(() => {
    const timer = window.setInterval(() => {
      if (document.visibilityState === "visible") refresh();
    }, POLL_INTERVAL_MS);
    return () => window.clearInterval(timer);
  }, [refresh]);

  function changeStatus(next: StatusFilter) {
    setStatus(next);
    setPage(1);
  }

  function changeSearch(next: string) {
    setSearch(next);
    setPage(1);
  }

  async function setRead(message: contactMessagesApi.ContactMessage, isRead: boolean) {
    try {
      const updated = await contactMessagesApi.setContactMessageRead(message.id, isRead);
      setMessages((current) => current.map((item) => (item.id === updated.id ? updated : item)));
      setViewing((current) => (current?.id === updated.id ? updated : current));
      notifyContactMessagesChanged();
      refresh();
      return updated;
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't update the message.");
      return null;
    }
  }

  async function openMessage(message: contactMessagesApi.ContactMessage) {
    setViewing(message);
    if (!message.is_read) await setRead(message, true);
  }

  async function handleDelete(message: contactMessagesApi.ContactMessage) {
    if (!confirm(`Delete the message from ${message.name}? This can't be undone.`)) return;
    try {
      await contactMessagesApi.deleteContactMessage(message.id);
      toast.success("Message deleted.");
      setViewing(null);
      notifyContactMessagesChanged();
      refresh();
    } catch (err) {
      toast.error(err instanceof ApiError ? err.message : "Couldn't delete the message.");
    }
  }

  const isFiltered = Boolean(search.trim()) || status !== "all";

  return (
    <div>
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-2xl font-semibold text-foreground">Messages</h1>
          <p className="mt-1 text-sm text-muted">Enquiries sent from the website's Contact page.</p>
        </div>
      </div>

      <div className="mt-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
        <StatCard label="Unread" value={stats?.unread ?? "-"} caption="Waiting for a reply" icon={<MessagesIcon />} />
        <StatCard label="Received today" value={stats?.today ?? "-"} icon={<MessagesIcon />} />
        <StatCard label="All messages" value={stats?.total ?? "-"} icon={<MessagesIcon />} />
      </div>

      <div className="mt-6 flex flex-col gap-3 border border-border bg-surface p-4 sm:flex-row sm:items-center sm:justify-between">
        <label className="relative block w-full sm:max-w-sm">
          <span className="sr-only">Search messages</span>
          <SearchIcon className="pointer-events-none absolute top-1/2 left-3 h-4 w-4 -translate-y-1/2 text-ink-400" />
          <input
            type="search"
            value={search}
            onChange={(event) => changeSearch(event.target.value)}
            placeholder="Search name, email, phone or message"
            className="w-full border border-border bg-surface py-2 pr-3 pl-9 text-sm text-foreground outline-none"
          />
        </label>
        <div role="tablist" aria-label="Filter by status" className="inline-flex self-start rounded-xl bg-canvas p-1 sm:self-auto">
          {statusFilters.map((option) => {
            const isActive = option.value === status;
            return (
              <button
                key={option.value}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => changeStatus(option.value)}
                className={`rounded-lg px-4 py-1.5 text-sm font-medium transition ${
                  isActive ? "bg-white text-ink-900 shadow-sm" : "text-ink-500 hover:text-ink-900"
                }`}
              >
                {option.label}
                {option.value === "unread" && stats && stats.unread > 0 ? (
                  <span className="ml-1.5 text-xs text-ink-400 tabular-nums">{stats.unread}</span>
                ) : null}
              </button>
            );
          })}
        </div>
      </div>

      {loadFailed ? (
        <p className="mt-3 rounded-xl bg-status-critical-bg px-4 py-3 text-sm text-status-critical-fg">
          Couldn't load messages. Check your connection - the list refreshes automatically.
        </p>
      ) : null}

      {isLoading && messages.length === 0 ? (
        <div className="mt-3 flex flex-col gap-2">
          {Array.from({ length: 4 }, (_, index) => (
            <div key={index} className="h-20 animate-pulse rounded-2xl bg-ink-100/70" />
          ))}
        </div>
      ) : messages.length === 0 ? (
        <div className="mt-3 flex flex-col items-center border border-border bg-surface px-6 py-14 text-center">
          <span className="flex h-12 w-12 items-center justify-center rounded-2xl bg-canvas text-ink-900">
            <MessagesIcon className="h-5 w-5" />
          </span>
          <p className="mt-4 font-medium text-ink-900">{isFiltered ? "No messages match" : "No messages yet"}</p>
          <p className="mt-1 max-w-sm text-sm text-ink-500">
            {isFiltered
              ? "Try a different search or filter."
              : "When someone sends a message from the website's Contact page, it will appear here."}
          </p>
        </div>
      ) : (
        <div>
          {/* Phones & small tablets: one card per message. */}
          <ul className="mt-3 flex flex-col gap-2 md:hidden">
            {messages.map((message) => (
              <li key={message.id}>
                <button
                  type="button"
                  onClick={() => openMessage(message)}
                  className="flex w-full gap-3 border border-border bg-surface p-4 text-left"
                >
                  <span
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                      message.is_read ? "bg-canvas text-ink-500" : "bg-ink-900 text-white"
                    }`}
                  >
                    {initialsOf(message.name)}
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="flex items-baseline justify-between gap-2">
                      <span className={`truncate text-sm ${message.is_read ? "text-ink-700" : "font-semibold text-ink-900"}`}>
                        {message.name}
                      </span>
                      <span className="shrink-0 text-xs text-ink-400">{relativeTime(message.created_at)}</span>
                    </span>
                    <span className="block truncate text-xs text-ink-500">{message.email}</span>
                    <span className={`mt-1.5 line-clamp-2 text-sm ${message.is_read ? "text-ink-500" : "text-ink-700"}`}>
                      {message.message}
                    </span>
                    {!message.is_read ? (
                      <span className="mt-2 inline-block">
                        <StatusBadge tone="warning">New</StatusBadge>
                      </span>
                    ) : null}
                  </span>
                </button>
              </li>
            ))}
          </ul>

          {/* Tablets & up: table. */}
          <div className="mt-3 hidden overflow-x-auto border border-border bg-surface md:block">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border text-left">
                  <th className="px-4 py-3 font-medium">From</th>
                  <th className="px-4 py-3 font-medium">Message</th>
                  <th className="px-4 py-3 font-medium whitespace-nowrap">Received</th>
                  <th className="px-4 py-3 font-medium">Status</th>
                  <th className="px-4 py-3 font-medium">
                    <span className="sr-only">Actions</span>
                  </th>
                </tr>
              </thead>
              <tbody>
                {messages.map((message) => (
                  <tr
                    key={message.id}
                    onClick={() => openMessage(message)}
                    className="cursor-pointer border-b border-border last:border-0"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <span
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-semibold ${
                            message.is_read ? "bg-canvas text-ink-500" : "bg-ink-900 text-white"
                          }`}
                        >
                          {initialsOf(message.name)}
                        </span>
                        <div className="min-w-0">
                          <p className={`truncate ${message.is_read ? "text-ink-700" : "font-semibold text-ink-900"}`}>
                            {message.name}
                          </p>
                          <p className="truncate text-xs text-ink-500">{message.email}</p>
                          {message.phone ? <p className="text-xs text-ink-500">{formatPhone(message.phone)}</p> : null}
                        </div>
                      </div>
                    </td>
                    <td className="max-w-md px-4 py-3.5">
                      <p className={`line-clamp-2 ${message.is_read ? "text-ink-500" : "text-ink-800"}`}>{message.message}</p>
                    </td>
                    <td className="px-4 py-3.5 whitespace-nowrap">
                      <p className="text-ink-700">{relativeTime(message.created_at)}</p>
                      <p className="text-xs text-ink-400">{formatDateTime(message.created_at)}</p>
                    </td>
                    <td className="px-4 py-3.5">
                      {message.is_read ? (
                        <StatusBadge tone="neutral">Read</StatusBadge>
                      ) : (
                        <StatusBadge tone="warning">New</StatusBadge>
                      )}
                    </td>
                    <td className="px-4 py-3.5 text-right whitespace-nowrap" onClick={(event) => event.stopPropagation()}>
                      <button
                        type="button"
                        onClick={() => openMessage(message)}
                        aria-label={`Open message from ${message.name}`}
                        title="Open"
                        className={iconButtonClasses}
                      >
                        <EyeIcon />
                      </button>
                      {isManager ? (
                        <button
                          type="button"
                          onClick={() => handleDelete(message)}
                          aria-label={`Delete message from ${message.name}`}
                          title="Delete"
                          className={`${iconButtonClasses} hover:text-status-critical-fg`}
                        >
                          <TrashIcon />
                        </button>
                      ) : null}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>

          <Pagination page={page} pageSize={PAGE_SIZE} total={total} onPageChange={setPage} />
        </div>
      )}

      <Modal isOpen={viewing !== null} onClose={() => setViewing(null)} maxWidthClassName="max-w-lg">
        {viewing ? (
          <>
            <div className="flex items-start gap-4 pr-10">
              <span className="flex h-12 w-12 shrink-0 items-center justify-center rounded-full bg-ink-900 text-sm font-semibold text-white">
                {initialsOf(viewing.name)}
              </span>
              <div className="min-w-0">
                <h2 className="truncate text-lg font-semibold text-ink-900">{viewing.name}</h2>
                <p className="text-sm text-ink-500">{formatDateTime(viewing.created_at)}</p>
              </div>
            </div>

            <dl className="mt-5 grid gap-3 rounded-2xl bg-canvas p-4 text-sm sm:grid-cols-2">
              <div className="min-w-0">
                <dt className="text-xs text-ink-500">Email</dt>
                <dd className="truncate">
                  <a href={`mailto:${viewing.email}`} className="font-medium text-ink-900 hover:underline">
                    {viewing.email}
                  </a>
                </dd>
              </div>
              <div>
                <dt className="text-xs text-ink-500">Phone</dt>
                <dd className="font-medium text-ink-900">
                  {viewing.phone ? (
                    <a href={phoneLinks(viewing.phone).tel} className="hover:underline">
                      {formatPhone(viewing.phone)}
                    </a>
                  ) : (
                    <span className="font-normal text-ink-400">Not provided</span>
                  )}
                </dd>
              </div>
            </dl>

            <div className="mt-5">
              <p className="text-xs text-ink-500">Message</p>
              <p className="mt-1.5 max-h-72 overflow-y-auto text-sm leading-relaxed whitespace-pre-wrap text-ink-900">
                {viewing.message}
              </p>
            </div>

            <p className="mt-5 flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-ink-500">
              <span>
                {viewing.is_read
                  ? `Read${viewing.read_by_name ? ` by ${viewing.read_by_name}` : ""}${
                      viewing.read_at ? ` · ${formatDateTime(viewing.read_at)}` : ""
                    }`
                  : "Unread"}
              </span>
              <span aria-hidden="true">·</span>
              <button
                type="button"
                onClick={() => setRead(viewing, !viewing.is_read)}
                className="font-medium text-ink-900 underline-offset-2 hover:underline"
              >
                Mark as {viewing.is_read ? "unread" : "read"}
              </button>
            </p>

            <div className="mt-6 flex flex-col gap-2 border-t border-ink-100 pt-5 sm:flex-row sm:flex-wrap">
              <a
                href={`mailto:${viewing.email}?subject=${encodeURIComponent("Re: your message to Vismaya")}`}
                className="btn-premium bg-primary text-surface hover:bg-primary-600"
              >
                Reply by email
              </a>
              {viewing.phone ? (
                <a
                  href={phoneLinks(viewing.phone).whatsapp}
                  target="_blank"
                  rel="noreferrer"
                  className="btn-premium border border-ink-900 bg-transparent text-ink-900 hover:bg-ink-900 hover:text-white"
                >
                  WhatsApp
                </a>
              ) : null}
              {isManager ? (
                <button
                  type="button"
                  onClick={() => handleDelete(viewing)}
                  className="btn-premium border border-transparent bg-transparent text-status-critical-fg hover:bg-status-critical-bg sm:ml-auto"
                >
                  <TrashIcon /> Delete
                </button>
              ) : null}
            </div>
          </>
        ) : null}
      </Modal>
    </div>
  );
}
