import { api } from './api';
import { dayKey } from './format';

// Orders in these states are not counted as sales (CANCELLED is set from the admin Sales tab).
const NOT_A_SALE = new Set(['CANCELLED', 'REJECTED', 'DENIED']);

// Order lines never change after checkout, so fetch each order's lines only once.
const lineCache = new Map();

export async function loadOrderLines(orders) {
  const missing = orders.filter(o => !lineCache.has(o.id));
  for (let i = 0; i < missing.length; i += 15) {            // small batches, not 500 requests at once
    await Promise.all(missing.slice(i, i + 15).map(async o => {
      lineCache.set(o.id, await api(`/api/admin/orders/${o.id}/items`));
    }));
  }
  return lineCache;
}

const sum = (list, fn) => list.reduce((s, x) => s + fn(x), 0);
const byRevenueDesc = (a, b) => b.revenue - a.revenue;

/** Turns raw orders + their lines into the numbers the charts and the PDF need. */
export function summarize(orders, lines, items, customers) {
  const sales = orders.filter(o => !NOT_A_SALE.has(String(o.status || '').toUpperCase()));
  const itemById = Object.fromEntries(items.map(i => [i.itemID, i]));
  const custName = id => {
    const c = customers.find(x => x.id === id);
    return c ? `${c.firstName} ${c.lastName}` : `Customer #${id}`;
  };

  const allLines = sales.flatMap(o => (lines.get(o.id) || []).map(l => ({ ...l, order: o })));
  const revenue = sum(sales, o => Number(o.totalAmount || 0));

  const group = (rows, keyFn) => {
    const m = new Map();
    rows.forEach(r => { const k = keyFn(r); m.set(k, [...(m.get(k) || []), r]); });
    return m;
  };

  const byDay = [...group(sales, o => dayKey(o.dateOfPurchase))]
    .map(([date, os]) => ({ date, orders: os.length, revenue: sum(os, o => Number(o.totalAmount || 0)) }))
    .sort((a, b) => a.date.localeCompare(b.date));

  const lineRevenue = l => Number(l.priceAtPurchase || 0) * Number(l.quantity || 0);
  const byProduct = [...group(allLines, l => l.itemID)]
    .map(([itemID, ls]) => ({ itemID, name: itemById[itemID]?.name || itemID, units: sum(ls, l => l.quantity || 0), revenue: sum(ls, lineRevenue) }))
    .sort(byRevenueDesc);

  const byCategory = [...group(allLines, l => itemById[l.itemID]?.category || 'Unknown')]
    .map(([category, ls]) => ({ category, units: sum(ls, l => l.quantity || 0), revenue: sum(ls, lineRevenue) }))
    .sort(byRevenueDesc);

  const topCustomers = [...group(sales, o => o.customerID)]
    .map(([id, os]) => ({ id, name: custName(id), orders: os.length, revenue: sum(os, o => Number(o.totalAmount || 0)) }))
    .sort(byRevenueDesc)
    .slice(0, 5);

  return {
    revenue,
    orderCount: sales.length,
    units: sum(allLines, l => l.quantity || 0),
    average: sales.length ? revenue / sales.length : 0,
    byDay, byProduct, byCategory, topCustomers,
    orders: sales.map(o => ({ ...o, customerName: custName(o.customerID) }))
      .sort((a, b) => String(b.dateOfPurchase).localeCompare(String(a.dateOfPurchase))),
  };
}
