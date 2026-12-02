import type { ReactNode } from "react";

export type AdminListItem = {
  id: string;
  title: string;
  subtitle?: string;
  meta?: string;
  thumb?: string;
};

type Props = {
  items: AdminListItem[];
  selectedId: string | null;
  onSelect: (id: string | null) => void;
  detail: ReactNode;
  listLabel: string;
  emptyList?: ReactNode;
  emptyDetail?: ReactNode;
};

export function AdminSplitPanel({
  items,
  selectedId,
  onSelect,
  detail,
  listLabel,
  emptyList,
  emptyDetail,
}: Props) {
  const hasSelection = selectedId !== null && items.some((item) => item.id === selectedId);

  return (
    <div className={`admin-layout${hasSelection ? " has-selection" : ""}`}>
      <div className="admin-list" aria-label={listLabel}>
        {items.length === 0
          ? (emptyList ?? <p className="admin-hint">Nothing here yet.</p>)
          : items.map((item) => (
              <button
                key={item.id}
                type="button"
                className={`admin-list-item${selectedId === item.id ? " is-selected" : ""}`}
                onClick={() => onSelect(item.id)}
              >
                {item.thumb ? (
                  <span className="admin-list-thumb">
                    <img src={item.thumb} alt="" />
                  </span>
                ) : (
                  <span className="admin-list-thumb admin-list-thumb-empty" aria-hidden="true" />
                )}
                <span className="admin-list-copy">
                  <strong>{item.title}</strong>
                  {item.subtitle ? <span>{item.subtitle}</span> : null}
                  {item.meta ? <em>{item.meta}</em> : null}
                </span>
              </button>
            ))}
      </div>
      <section className="admin-detail">
        {hasSelection ? (
          <>
            <button
              type="button"
              className="admin-back-list admin-link-button"
              onClick={() => onSelect(null)}
            >
              Back to list
            </button>
            {detail}
          </>
        ) : (
          (emptyDetail ?? (
            <p className="admin-hint admin-detail-placeholder">Select an item to edit.</p>
          ))
        )}
      </section>
    </div>
  );
}