// Fired after the Messages page reads, unreads or deletes a message so the
// sidebar's unread badge can refresh without a full page reload.
export const CONTACT_MESSAGES_CHANGED_EVENT = "contact-messages-changed";

export function notifyContactMessagesChanged(): void {
  window.dispatchEvent(new Event(CONTACT_MESSAGES_CHANGED_EVENT));
}
