"use client";

import Link from "next/link";
import { Pagination } from "@/components/Pagination";
import { PAGE_SIZE } from "@/lib/pagination";
import { useUrlParam } from "@/lib/useUrlParam";

export interface LinkItem {
  key: string;
  href: string;
  title: string;
  detail: string;
}

/** A paged list of links. The page (one-based) is kept in the URL under `param`, so each list on a screen has its own. */
export function PagedLinkList({ items, param }: { items: LinkItem[]; param: string }) {
  const [pageParam, setPageParam] = useUrlParam(param, "1");
  const lastPage = Math.max(Math.ceil(items.length / PAGE_SIZE) - 1, 0);
  const page = Math.min(Math.max((Number.parseInt(pageParam, 10) || 1) - 1, 0), lastPage);
  const setPage = (next: number) => setPageParam(String(next + 1));
  const visible = items.slice(page * PAGE_SIZE, (page + 1) * PAGE_SIZE);

  return (
    <div>
      <ul className="space-y-2">
        {visible.map((item) => (
          <li key={item.key}>
            <Link href={item.href} className="block rounded-sm border border-border px-3.5 py-2.5 text-sm hover:border-accent">
              <span className="font-semibold text-fg-strong">{item.title}</span>
              <span className="block text-xs text-fg-muted">{item.detail}</span>
            </Link>
          </li>
        ))}
      </ul>
      <Pagination
        page={page}
        hasPrev={page > 0}
        hasNext={(page + 1) * PAGE_SIZE < items.length}
        onPrev={() => setPage(page - 1)}
        onNext={() => setPage(page + 1)}
      />
    </div>
  );
}
