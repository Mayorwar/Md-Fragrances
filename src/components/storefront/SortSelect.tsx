"use client";

import React from "react";
import { useRouter, useSearchParams } from "next/navigation";

interface SortSelectProps {
  currentSort: string;
}

export function SortSelect({ currentSort }: SortSelectProps) {
  const router = useRouter();
  const searchParams = useSearchParams();

  const handleSortChange = (e: React.ChangeEvent<HTMLSelectElement>) => {
    const params = new URLSearchParams(searchParams.toString());
    params.set("sort", e.target.value);
    router.push(`/shop?${params.toString()}`);
  };

  return (
    <div className="flex items-center gap-2">
      <label htmlFor="sort-dropdown" className="text-xs font-medium text-stone-600 whitespace-nowrap">
        Sort by:
      </label>
      <select
        id="sort-dropdown"
        value={currentSort}
        onChange={handleSortChange}
        className="text-xs font-medium bg-stone-50 border border-stone-300 rounded px-2.5 py-1.5 focus:border-brand focus:ring-1 focus:ring-brand outline-none"
      >
        <option value="newest">Newest Arrivals</option>
        <option value="featured">Best Sellers</option>
        <option value="price_asc">Price: Low to High</option>
        <option value="price_desc">Price: High to Low</option>
      </select>
    </div>
  );
}
