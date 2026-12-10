"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import type { Customer } from "@/lib/db";

function messageFrom(error: unknown) {
  return error instanceof Error ? error.message : "server";
}

export function CustomersClient({ initialCustomers }: { initialCustomers: Customer[] }) {
  const t = useTranslations("Customers");
  const [customers, setCustomers] = useState(initialCustomers);
  const [name, setName] = useState("");
  const [email, setEmail] = useState("");
  const [company, setCompany] = useState("");
  const [phone, setPhone] = useState("");
  const [query, setQuery] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [edit, setEdit] = useState({ name: "", email: "", company: "", phone: "" });
  const [error, setError] = useState("");
  const [pending, setPending] = useState(false);

  const normalizedQuery = query.trim().toLowerCase();
  const visibleCustomers = customers.filter((customer) =>
    !normalizedQuery || `${customer.name} ${customer.email} ${customer.company} ${customer.phone}`.toLowerCase().includes(normalizedQuery),
  );

  function translateError(key: string) {
    return t.has(`errors.${key}`) ? t(`errors.${key}` as any) : t("errors.server" as any);
  }

  async function refresh() {
    const response = await fetch("/api/customers");
    if (!response.ok) throw new Error("server");
    const data = await response.json();
    setCustomers(data.customers ?? []);
  }

  async function createCustomer(event: React.FormEvent) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      const response = await fetch("/api/customers", {
        method: "POST",
        headers: { "content-type": "application/json" },
        body: JSON.stringify({ name, email, company, phone }),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "server");
      await refresh();
      setName(""); setEmail(""); setCompany(""); setPhone("");
    } catch (err) {
      setError(translateError(messageFrom(err)));
    } finally { setPending(false); }
  }

  async function updateCustomer(id: string, patch: Partial<Customer>) {
    setPending(true); setError("");
    try {
      const response = await fetch(`/api/customers/${id}`, {
        method: "PATCH",
        headers: { "content-type": "application/json" },
        body: JSON.stringify(patch),
      });
      const data = await response.json().catch(() => ({}));
      if (!response.ok) throw new Error(data.error || "server");
      await refresh();
      setEditingId(null);
    } catch (err) { setError(translateError(messageFrom(err))); }
    finally { setPending(false); }
  }

  async function removeCustomer(id: string) {
    if (!window.confirm(t("confirmDelete"))) return;
    setPending(true); setError("");
    try {
      const response = await fetch(`/api/customers/${id}`, { method: "DELETE" });
      if (!response.ok) {
        const data = await response.json().catch(() => ({}));
        throw new Error(data.error || "server");
      }
      await refresh();
    } catch (err) { setError(translateError(messageFrom(err))); }
    finally { setPending(false); }
  }

  function startEdit(customer: Customer) {
    setEditingId(customer.id);
    setEdit({ name: customer.name, email: customer.email, company: customer.company, phone: customer.phone });
    setError("");
  }

  return (
    <div className="space-y-8">
      <section className="rounded-xl border border-slate-200 bg-white p-6">
        <h2 className="text-lg font-semibold text-slate-900">{t("addTitle")}</h2>
        <form onSubmit={createCustomer} className="mt-4 grid gap-4 md:grid-cols-2">
          <div>
            <label htmlFor="customer-name" className="block text-sm font-medium text-slate-700">{t("name")}</label>
            <input id="customer-name" name="name" required maxLength={120} value={name} onChange={(e) => setName(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="customer-email" className="block text-sm font-medium text-slate-700">{t("email")}</label>
            <input id="customer-email" name="email" type="email" maxLength={254} value={email} onChange={(e) => setEmail(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="customer-company" className="block text-sm font-medium text-slate-700">{t("company")}</label>
            <input id="customer-company" maxLength={120} value={company} onChange={(e) => setCompany(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div>
            <label htmlFor="customer-phone" className="block text-sm font-medium text-slate-700">{t("phone")}</label>
            <input id="customer-phone" type="tel" maxLength={60} value={phone} onChange={(e) => setPhone(e.target.value)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
          </div>
          <div className="md:col-span-2"><button type="submit" disabled={pending} className="rounded-lg bg-brand-600 px-4 py-2 text-sm font-medium text-white hover:bg-brand-700 disabled:opacity-50">{pending ? t("saving") : t("addButton")}</button></div>
        </form>
      </section>

      <section className="rounded-xl border border-slate-200 bg-white p-4">
        <label htmlFor="customer-search" className="block text-sm font-medium text-slate-700">{t("search" as any)}</label>
        <input id="customer-search" type="search" value={query} onChange={(e) => setQuery(e.target.value)} placeholder={t("searchPlaceholder" as any)} className="mt-1 w-full rounded-lg border border-slate-300 px-3 py-2 text-sm" />
      </section>

      {error && <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">{error}</p>}

      {customers.length === 0 ? <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">{t("empty")}</p> : visibleCustomers.length === 0 ? <p className="rounded-xl border border-dashed border-slate-300 bg-white p-8 text-center text-sm text-slate-500">{t("noResults" as any)}</p> : (
        <div className="grid gap-4">
          {visibleCustomers.map((customer) => (
            <article key={customer.id} className="rounded-xl border border-slate-200 bg-white p-5">
              {editingId === customer.id ? (
                <form className="grid gap-3 md:grid-cols-2" onSubmit={(event) => { event.preventDefault(); void updateCustomer(customer.id, edit); }}>
                  <input aria-label={t("name")} required maxLength={120} value={edit.name} onChange={(e) => setEdit({ ...edit, name: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  <input aria-label={t("email")} type="email" maxLength={254} value={edit.email} onChange={(e) => setEdit({ ...edit, email: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  <input aria-label={t("company")} maxLength={120} value={edit.company} onChange={(e) => setEdit({ ...edit, company: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  <input aria-label={t("phone")} maxLength={60} value={edit.phone} onChange={(e) => setEdit({ ...edit, phone: e.target.value })} className="rounded-lg border border-slate-300 px-3 py-2 text-sm" />
                  <div className="flex gap-2 md:col-span-2"><button type="submit" disabled={pending} className="rounded-lg bg-brand-600 px-3 py-2 text-sm font-medium text-white disabled:opacity-50">{t("save")}</button><button type="button" onClick={() => setEditingId(null)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm">{t("cancel")}</button></div>
                </form>
              ) : (
                <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
                  <div><h3 className="font-semibold text-slate-900">{customer.name}</h3><p className="mt-1 text-sm text-slate-600">{[customer.company, customer.email, customer.phone].filter(Boolean).join(" · ")}</p></div>
                  <div className="flex shrink-0 gap-2"><button type="button" onClick={() => startEdit(customer)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm hover:bg-slate-50">{t("edit")}</button><button type="button" onClick={() => void removeCustomer(customer.id)} disabled={pending} className="rounded-lg border border-red-200 px-3 py-2 text-sm text-red-700 hover:bg-red-50 disabled:opacity-50">{t("delete")}</button></div>
                </div>
              )}
            </article>
          ))}
        </div>
      )}
    </div>
  );
}
