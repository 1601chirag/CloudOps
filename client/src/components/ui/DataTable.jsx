import { ChevronLeft, ChevronRight } from 'lucide-react';
import { IconButton } from './Button.jsx';

const PINNED = 'bg-white group-hover:bg-slate-50 sm:sticky sm:right-0';

export function DataTable({ caption, columns, items, loading = false }) {
  return (
    <div className="relative overflow-x-auto" aria-busy={loading}>
      <table className={`w-full border-separate border-spacing-0 text-left text-sm ${loading ? 'opacity-60' : ''}`}>
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr className="text-xs text-muted">
            {columns.map(({ header, isActions }) => (
              <th
                key={header}
                scope="col"
                className={`border-b border-line px-4 py-2.5 font-medium whitespace-nowrap ${isActions ? PINNED : ''}`}
              >
                <span className={isActions ? 'sr-only' : ''}>{header}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {items.map((item) => (
            <tr key={item.id} className="group hover:bg-slate-50">
              {columns.map(({ header, render, isActions }) => (
                <td
                  key={header}
                  className={`border-line px-4 py-3 align-top group-not-last:border-b ${isActions ? PINNED : ''}`}
                >
                  {render(item)}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function Pagination({ pagination: { page, limit, total, totalPages }, onChange }) {
  const first = (page - 1) * limit + 1;
  const last = Math.min(page * limit, total);
  return (
    <nav
      aria-label="Pages"
      className="flex items-center justify-between border-t border-line px-4 py-2 text-sm text-muted"
    >
      <p>
        {first}–{last} of {total}
      </p>
      <div className="flex items-center gap-1">
        <IconButton
          icon={ChevronLeft}
          label="Previous page"
          disabled={page <= 1}
          onClick={() => onChange(page - 1)}
        />
        <IconButton
          icon={ChevronRight}
          label="Next page"
          disabled={page >= totalPages}
          onClick={() => onChange(page + 1)}
        />
      </div>
    </nav>
  );
}
