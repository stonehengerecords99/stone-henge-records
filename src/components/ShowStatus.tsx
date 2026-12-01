import type { Show } from "../data";

function TicketIcon() {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="currentColor"
        d="M20 12a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2H4a2 2 0 0 0-2 2v2a2 2 0 1 1 0 4v2a2 2 0 0 0 2 2h16a2 2 0 0 0 2-2v-2a2 2 0 0 0-2-2Zm-9 3.5H9.5v-7H11v7Zm4 0h-1.5v-7H15v7Z"
      />
    </svg>
  );
}

export function ShowStatus({ status }: { status: Show["status"] }) {
  return (
    <span className="show-status">
      {status === "tickets" ? <TicketIcon /> : null}
      {status}
    </span>
  );
}
