"use client";

import React from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";

interface SortSelectProps {
  currentSort: string;
}

export function SortSelect({ currentSort }: SortSelectProps) {
  const router = useRouter();
  const pathname = usePathname();
  const searchParams = useSearchParams();

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const params = new URLSearchParams(searchParams.toString());
    if (e.target.value === "newest") {
      params.delete("sort");
    } else {
      params.set("sort", e.target.value);
    }
    const query = params.toString();
    router.push(query ? `${pathname}?${query}` : pathname);
  };

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="sort-dropdown" className="text-xs font-semibold text-stone-600 whitespace-nowrap">
        Sort by:
      </label>
      <select
        id="sort-dropdown"
        value={currentSort}
        onChange={handleSortChange}
        className="text-xs font-semibold text-stone-800 liquid-glass-subtle rounded-full px-3.5 py-2 focus:border-brand focus:ring-1 focus:ring-brand outline-none cursor-pointer"
      >
        <option value="newest">Newest Arrivals</option>
        <option value="featured">Best Sellers</option>
        <option value="price_asc">Price: Low to High</option>
        <option value="price_desc">Price: High to Low</option>
      </select>
    </div>
  );
}
