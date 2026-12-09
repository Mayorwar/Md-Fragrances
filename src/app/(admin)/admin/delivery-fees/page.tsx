"use client";

import React, { useState, useEffect } from "react";
import { formatNaira } from "@/lib/formatters";
import {
  Truck,
  Check,
  Edit2,
  Loader2,
  FileSpreadsheet,
  ToggleLeft,
  ToggleRight,
  Sparkles,
  AlertCircle,
  CheckCircle2,
} from "lucide-react";
import Link from "next/link";

interface StateFeeItem {
  id?: string;
  state: string;
  zone: string;
  fee: number;
  estimatedDays: string;
  isActive: boolean;
}

export default function AdminDeliveryFeesPage() {
  const [fees, setFees] = useState<StateFeeItem[]>([]);
  const [loading, setLoading] = useState(true);
  const [savingId, setSavingId] = useState<string | null>(null);
  const [selectedStates, setSelectedStates] = useState<string[]>([]);
  
  // Bulk state
  const [bulkFee, setBulkFee] = useState<string>("");
  const [bulkLoading, setBulkLoading] = useState(false);
  const [bulkMessage, setBulkMessage] = useState<string | null>(null);
  const [pageMessage, setPageMessage] = useState("");
  const [isError, setIsError] = useState(false);

  // CSV Import state
  const [showCsvBox, setShowCsvBox] = useState(false);
  const [csvText, setCsvText] = useState("");
  const [csvLoading, setCsvLoading] = useState(false);
  const [csvErrors, setCsvErrors] = useState<string[]>([]);

  // Inline editing
  const [editingState, setEditingState] = useState<string | null>(null);
  const [editFee, setEditFee] = useState<number>(0);
  const [editDays, setEditDays] = useState<string>("");

  useEffect(() => {
    fetchFees();
  }, []);

  const fetchFees = async () => {
    try {
      setLoading(true);
      const res = await fetch("/api/admin/delivery-fees");
      const data = await res.json();
      if (!res.ok || !data.fees) throw new Error(data.error || "Could not load delivery fees from PostgreSQL.");
      setFees(data.fees); setPageMessage(""); setIsError(false);
    } catch (error) {
      setPageMessage(error instanceof Error ? error.message : "Could not load delivery fees."); setIsError(true);
    } finally {
      setLoading(false);
    }
  };

  const handleSelectAll = (e: React.ChangeEvent<HTMLInputElement>) => {
    if (e.target.checked) {
      setSelectedStates(fees.map((f) => f.state));
    } else {
      setSelectedStates([]);
    }
  };

  const toggleSelectState = (state: string) => {
    setSelectedStates((prev) =>
      prev.includes(state) ? prev.filter((s) => s !== state) : [...prev, state]
    );
  };

  const startEdit = (item: StateFeeItem) => {
    setEditingState(item.state);
    setEditFee(item.fee);
    setEditDays(item.estimatedDays);
  };

  const saveInlineEdit = async (stateName: string) => {
    setSavingId(stateName);
    try {
      const res = await fetch("/api/admin/delivery-fees", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          state: stateName,
          fee: editFee,
          estimatedDays: editDays,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Delivery fee could not be saved.");
      setFees((prev) => prev.map((f) => f.state === stateName ? data.fee : f));
      setEditingState(null); setPageMessage(`${stateName} delivery fee saved.`); setIsError(false);
    } catch (error) {
      setPageMessage(error instanceof Error ? error.message : "Delivery fee could not be saved."); setIsError(true);
    } finally {
      setSavingId(null);
    }
  };

  const toggleActive = async (item: StateFeeItem) => {
    setSavingId(item.state);
    const newActive = !item.isActive;
    try {
      const res = await fetch("/api/admin/delivery-fees", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          state: item.state,
          isActive: newActive,
        }),
      });

      const data = await res.json();
      if (!res.ok || !data.success) throw new Error(data.error || "Delivery state visibility could not be saved.");
      setFees((prev) => prev.map((f) => f.state === item.state ? data.fee : f));
      setPageMessage(`${item.state} delivery visibility saved.`); setIsError(false);
    } catch (error) {
      setPageMessage(error instanceof Error ? error.message : "Delivery state visibility could not be saved."); setIsError(true);
    } finally {
      setSavingId(null);
    }
  };

  const handleApplyBulkFee = async () => {
    const feeNum = Number(bulkFee);
    if (isNaN(feeNum) || feeNum < 0 || selectedStates.length === 0) return;

    setBulkLoading(true);
    setBulkMessage(null);
    try {
      const res = await fetch("/api/admin/delivery-fees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "bulk_set_price",
          states: selectedStates,
          fee: feeNum,
        }),
      });
      const data = await res.json();
      if (res.ok) {
        setFees((prev) =>
          prev.map((f) =>
            selectedStates.includes(f.state) ? { ...f, fee: feeNum } : f
          )
        );
        setBulkMessage(`Updated standard fee to ${formatNaira(feeNum)} for ${selectedStates.length} states.`);
        setBulkFee("");
        setSelectedStates([]);
        setPageMessage(data.message || "Bulk delivery fees saved."); setIsError(false);
        setTimeout(() => setBulkMessage(null), 4000);
      } else throw new Error(data.error || "Bulk delivery fees could not be saved.");
    } catch (error) {
      setPageMessage(error instanceof Error ? error.message : "Bulk delivery fees could not be saved."); setIsError(true);
    } finally {
      setBulkLoading(false);
    }
  };

  const handleBulkToggle = async (active: boolean) => {
    if (selectedStates.length === 0) return;

    setBulkLoading(true);
    try {
      const res = await fetch("/api/admin/delivery-fees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "bulk_toggle_active",
          states: selectedStates,
          isActive: active,
        }),
      });
      const data = await res.json();
      if (res.ok && data.success) {
        setFees((prev) =>
          prev.map((f) =>
            selectedStates.includes(f.state) ? { ...f, isActive: active } : f
          )
        );
        setSelectedStates([]);
        setPageMessage("Delivery visibility changes saved."); setIsError(false);
      } else throw new Error(data.error || "Delivery visibility changes could not be saved.");
    } catch (error) {
      setPageMessage(error instanceof Error ? error.message : "Delivery visibility changes could not be saved."); setIsError(true);
    } finally {
      setBulkLoading(false);
    }
  };

  const handleCsvImport = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!csvText.trim()) return;

    setCsvLoading(true);
    setCsvErrors([]);
    try {
      const res = await fetch("/api/admin/delivery-fees", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          action: "import_csv",
          csvData: csvText,
        }),
      });

      const data = await res.json();
      if (res.ok && data.fees) {
        setFees(data.fees);
        setCsvText("");
        setShowCsvBox(false);
        setBulkMessage(`Successfully imported rates for ${data.updatedCount} states.`);
        setTimeout(() => setBulkMessage(null), 4000);
      } else if (data.errors) {
        setCsvErrors(data.errors);
      }
    } catch (error) {
      setPageMessage(error instanceof Error ? error.message : "CSV import failed."); setIsError(true);
    } finally {
      setCsvLoading(false);
    }
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-2xl font-bold text-stone-900 tracking-tight">
            Nationwide Delivery Rates
          </h1>
          <p className="text-xs text-stone-500 mt-1">
            Manage live shipping rates, estimated transit times, and active state toggles for all 36 states and the FCT.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <a href="/delivery-returns" target="_blank" rel="noreferrer" className="text-xs underline text-brand">Preview ↗</a>
          <Link
            href="/admin/settings"
            className="px-3 py-1.5 bg-stone-100 hover:bg-stone-200 text-stone-800 text-xs font-semibold rounded-md border border-stone-300 transition flex items-center gap-1.5"
          >
            <Sparkles className="w-3.5 h-3.5 text-brand" /> Delivery Rules (Free Shipping & Pickup)
          </Link>
          <button
            onClick={() => setShowCsvBox(!showCsvBox)}
            className="px-3 py-1.5 bg-stone-900 hover:bg-black text-white text-xs font-semibold rounded-md transition flex items-center gap-1.5"
          >
            <FileSpreadsheet className="w-3.5 h-3.5" /> CSV Import
          </button>
        </div>
      </div>

      {pageMessage && <p role={isError ? "alert" : "status"} className={`rounded p-3 text-sm ${isError ? "bg-red-50 text-red-800" : "bg-emerald-50 text-emerald-800"}`}>{pageMessage}</p>}

      {bulkMessage && (
        <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-md text-xs text-emerald-800 flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 text-emerald-600 flex-shrink-0" />
          <span>{bulkMessage}</span>
        </div>
      )}

      {/* CSV Import Box */}
      {showCsvBox && (
        <form
          onSubmit={handleCsvImport}
          className="bg-white p-5 rounded-lg border border-stone-300 shadow-clean space-y-3 text-xs"
        >
          <div className="flex justify-between items-center">
            <h3 className="font-bold text-stone-900 uppercase tracking-wider flex items-center gap-1.5">
              <FileSpreadsheet className="w-4 h-4 text-brand" />
              Batch CSV Rate Importer
            </h3>
            <button
              type="button"
              onClick={() => setShowCsvBox(false)}
              className="text-stone-400 hover:text-stone-700"
            >
              ✕ Close
            </button>
          </div>
          <p className="text-stone-500">
            Paste one state per line in the format: <code className="bg-stone-100 px-1 py-0.5 rounded text-stone-800">State, Fee, EstimatedDays</code> (or just <code className="bg-stone-100 px-1 py-0.5 rounded text-stone-800">State, Fee</code>).
          </p>
          <textarea
            rows={5}
            value={csvText}
            onChange={(e) => setCsvText(e.target.value)}
            placeholder={`Lagos, 2500, 1-2 business days\nAbuja (FCT), 4000, 2-3 business days\nRivers, 4500, 2-4 business days`}
            className="w-full p-2.5 font-mono text-xs border border-stone-300 rounded outline-none focus:border-brand"
          />
          {csvErrors.length > 0 && (
            <div className="p-2 bg-red-50 text-red-700 rounded text-xs space-y-1">
              {csvErrors.map((err, i) => (
                <div key={i}>• {err}</div>
              ))}
            </div>
          )}
          <div className="flex justify-end gap-2">
            <button
              type="button"
              onClick={() => setShowCsvBox(false)}
              className="px-3 py-1.5 border border-stone-300 rounded text-stone-600 hover:bg-stone-50"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={csvLoading || !csvText.trim()}
              className="px-4 py-1.5 bg-brand hover:bg-brand-hover text-white rounded font-semibold disabled:opacity-50 flex items-center gap-1.5"
            >
              {csvLoading ? <Loader2 className="w-3.5 h-3.5 animate-spin" /> : <Check className="w-3.5 h-3.5" />}
              Import & Update Rates
            </button>
          </div>
        </form>
      )}

      {/* Bulk Tool Header Bar */}
      <div className="bg-stone-50 p-3.5 rounded-lg border border-stone-200 flex flex-wrap items-center justify-between gap-3 text-xs">
        <div className="flex items-center gap-3">
          <label className="flex items-center gap-2 font-semibold text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={selectedStates.length > 0 && selectedStates.length === fees.length}
              onChange={handleSelectAll}
              className="rounded border-stone-300 text-brand focus:ring-brand"
            />
            <span>Select All ({selectedStates.length} selected)</span>
          </label>
        </div>

        {selectedStates.length > 0 && (
          <div className="flex flex-wrap items-center gap-2">
            <div className="flex items-center gap-1">
              <span className="text-stone-500">Set Fee (₦):</span>
              <input
                type="number"
                placeholder="e.g. 4500"
                value={bulkFee}
                onChange={(e) => setBulkFee(e.target.value)}
                className="w-24 px-2 py-1 bg-white border border-stone-300 rounded text-xs outline-none focus:border-brand"
              />
              <button
                type="button"
                onClick={handleApplyBulkFee}
                disabled={bulkLoading || !bulkFee}
                className="px-2.5 py-1 bg-stone-900 hover:bg-black text-white rounded font-medium disabled:opacity-50 transition"
              >
                Apply
              </button>
            </div>

            <div className="h-4 w-px bg-stone-300 mx-1" />

            <button
              type="button"
              onClick={() => handleBulkToggle(true)}
              disabled={bulkLoading}
              className="px-2 py-1 bg-emerald-50 text-emerald-800 border border-emerald-300 rounded font-medium hover:bg-emerald-100 transition"
            >
              Enable Selected
            </button>
            <button
              type="button"
              onClick={() => handleBulkToggle(false)}
              disabled={bulkLoading}
              className="px-2 py-1 bg-red-50 text-red-800 border border-red-300 rounded font-medium hover:bg-red-100 transition"
            >
              Disable Selected
            </button>
          </div>
        )}
      </div>

      {/* States Table */}
      <div className="bg-white rounded-lg border border-stone-200 shadow-clean overflow-hidden">
        {loading ? (
          <div className="p-12 text-center text-stone-400 flex items-center justify-center gap-2 text-xs">
            <Loader2 className="w-4 h-4 animate-spin text-brand" /> Loading live rates from database...
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-stone-200 bg-stone-50 text-stone-500 uppercase font-semibold">
                  <th className="py-3 px-4 w-10">
                    <span className="sr-only">Select</span>
                  </th>
                  <th className="py-3 px-4">State</th>
                  <th className="py-3 px-4">Geopolitical Zone</th>
                  <th className="py-3 px-4">Estimated Transit</th>
                  <th className="py-3 px-4">Standard Fee</th>
                  <th className="py-3 px-4 text-center">Status</th>
                  <th className="py-3 px-4 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100 text-stone-700">
                {fees.map((item) => {
                  const isSelected = selectedStates.includes(item.state);
                  const isEditing = editingState === item.state;
                  const isSaving = savingId === item.state;

                  return (
                    <tr
                      key={item.state}
                      className={`hover:bg-stone-50 transition ${
                        !item.isActive ? "bg-stone-50/50 opacity-60" : ""
                      } ${isSelected ? "bg-brand/5" : ""}`}
                    >
                      <td className="py-3 px-4">
                        <input
                          type="checkbox"
                          checked={isSelected}
                          onChange={() => toggleSelectState(item.state)}
                          className="rounded border-stone-300 text-brand focus:ring-brand"
                        />
                      </td>

                      <td className="py-3 px-4 font-bold text-stone-900">
                        {item.state}
                      </td>

                      <td className="py-3 px-4 text-stone-500">{item.zone}</td>

                      <td className="py-3 px-4">
                        {isEditing ? (
                          <input
                            type="text"
                            value={editDays}
                            onChange={(e) => setEditDays(e.target.value)}
                            className="w-36 px-2 py-1 border border-brand rounded text-xs outline-none bg-white"
                          />
                        ) : (
                          item.estimatedDays
                        )}
                      </td>

                      <td className="py-3 px-4 font-bold text-stone-900">
                        {isEditing ? (
                          <div className="flex items-center gap-1">
                            <span>₦</span>
                            <input
                              type="number"
                              value={editFee}
                              onChange={(e) => setEditFee(Number(e.target.value))}
                              className="w-24 px-2 py-1 border border-brand rounded text-xs outline-none bg-white"
                            />
                          </div>
                        ) : (
                          formatNaira(item.fee)
                        )}
                      </td>

                      <td className="py-3 px-4 text-center">
                        <button
                          type="button"
                          onClick={() => toggleActive(item)}
                          disabled={isSaving}
                          className={`inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[11px] font-semibold transition ${
                            item.isActive
                              ? "bg-emerald-100 text-emerald-800 hover:bg-emerald-200"
                              : "bg-stone-200 text-stone-600 hover:bg-stone-300"
                          }`}
                          title={item.isActive ? "Click to disable delivery to this state" : "Click to enable delivery to this state"}
                        >
                          {item.isActive ? (
                            <>
                              <ToggleRight className="w-3.5 h-3.5 text-emerald-600" /> Active
                            </>
                          ) : (
                            <>
                              <ToggleLeft className="w-3.5 h-3.5 text-stone-400" /> Inactive
                            </>
                          )}
                        </button>
                      </td>

                      <td className="py-3 px-4 text-right">
                        {isEditing ? (
                          <div className="flex items-center justify-end gap-1">
                            <button
                              type="button"
                              onClick={() => setEditingState(null)}
                              className="px-2 py-1 text-stone-500 hover:text-stone-800 text-[11px]"
                            >
                              Cancel
                            </button>
                            <button
                              type="button"
                              onClick={() => saveInlineEdit(item.state)}
                              disabled={isSaving}
                              className="px-2.5 py-1 bg-brand text-white rounded font-semibold text-[11px] flex items-center gap-1 shadow-sm"
                            >
                              {isSaving ? (
                                <Loader2 className="w-3 h-3 animate-spin" />
                              ) : (
                                <Check className="w-3 h-3" />
                              )}
                              Save
                            </button>
                          </div>
                        ) : (
                          <button
                            type="button"
                            onClick={() => startEdit(item)}
                            className="p-1 text-stone-400 hover:text-stone-800 transition"
                            title="Edit Rate & Transit Time"
                          >
                            <Edit2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
