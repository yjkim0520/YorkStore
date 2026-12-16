import { useCallback, useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { fmtDate, money } from '../../lib/format';

const STATUSES = ['ORDERED', 'SHIPPED', 'DELIVERED', 'CANCELLED'];   // CANCELLED orders are excluded from analytics

export default function SalesHistory({ items, customers, initialCustomer, show }) {
  const [filters, setFilters] = useState({ customerId: initialCustomer || '', itemId: '', startDate: '', endDate: '' });
  const [orders, setOrders] = useState([]);
  const [open, setOpen] = useState({});                  // orderId -> line items
  const set = k => e => setFilters(f => ({ ...f, [k]: e.target.value }));
  const itemName = id => items.find(i => i.itemID === id)?.name || id;
  const custName = id => { const c = customers.find(x => x.id === id); return c ? `${c.firstName} ${c.lastName}` : `Customer #${id}`; };

  const load = useCallback(async (f = filters) => {
    const q = new URLSearchParams(Object.entries(f).filter(([, v]) => v));
    try {
      const list = await api('/api/admin/orders?' + q);
      setOrders([...list].sort((a, b) => String(b.dateOfPurchase).localeCompare(String(a.dateOfPurchase))));
      setOpen({});
    } catch (err) { show(err.message, 'err'); }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [show]);

  useEffect(() => { load(); }, [load]);

  const clear = () => { const empty = { customerId: '', itemId: '', startDate: '', endDate: '' }; setFilters(empty); load(empty); };

  const toggle = async id => {
    if (open[id]) return setOpen(({ [id]: _drop, ...rest }) => rest);
    try {
      const lines = await api(`/api/admin/orders/${id}/items`);
      setOpen(o => ({ ...o, [id]: lines }));
    } catch (err) { show(err.message, 'err'); }
  };

  const changeStatus = async (o, status) => {
    try {
      await api(`/api/admin/orders/${o.id}/status`, { method: 'PUT', body: { status } });
      setOrders(list => list.map(x => (x.id === o.id ? { ...x, status } : x)));
      show(`Order #${o.id} marked ${status}.`);
    } catch (err) { show(err.message, 'err'); }
  };

  const total = orders.reduce((s, o) => s + Number(o.totalAmount || 0), 0);

  return (
    <div className="card">
      <h2>Sales history</h2>
      <div className="filters">
        <div><label>Customer</label>
          <select value={filters.customerId} onChange={set('customerId')}>
            <option value="">All customers</option>
            {customers.map(c => <option key={c.id} value={c.id}>{c.firstName} {c.lastName}</option>)}
          </select></div>
        <div><label>Product</label>
          <select value={filters.itemId} onChange={set('itemId')}>
            <option value="">All products</option>
            {items.map(i => <option key={i.itemID} value={i.itemID}>{i.name}</option>)}
          </select></div>
        <div><label>From</label><input type="date" value={filters.startDate} onChange={set('startDate')} /></div>
        <div><label>To</label><input type="date" value={filters.endDate} onChange={set('endDate')} /></div>
        <div className="row-actions"><button onClick={() => load(filters)}>Filter</button><button className="secondary" onClick={clear}>Clear</button></div>
      </div>
      <p className="muted">{orders.length} order(s), {money(total)} total</p>
      <div className="table-wrap">
        <table>
          <thead><tr><th>Order</th><th>Date</th><th>Customer</th><th>Total</th><th>Status</th><th>Shipped to</th></tr></thead>
          <tbody>
            {orders.map(o => (
              <OrderRows key={o.id} o={o} lines={open[o.id]} custName={custName} itemName={itemName}
                onToggle={() => toggle(o.id)} onStatus={s => changeStatus(o, s)} />
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function OrderRows({ o, lines, custName, itemName, onToggle, onStatus }) {
  const statuses = [...new Set([o.status, ...STATUSES])].filter(Boolean);
  return (
    <>
      <tr className="clickable" onClick={onToggle}>
        <td>#{o.id}</td><td>{fmtDate(o.dateOfPurchase)}</td><td>{custName(o.customerID)}</td><td>{money(o.totalAmount)}</td>
        <td onClick={e => e.stopPropagation()}>
          <select value={o.status || ''} onChange={e => onStatus(e.target.value)}>
            {statuses.map(s => <option key={s}>{s}</option>)}
          </select>
        </td>
        <td>{o.shippingAddress}</td>
      </tr>
      {lines && (
        <tr className="detail"><td colSpan={6}>
          {lines.length === 0 ? 'No line items' : lines.map(l => (
            <div key={l.id}>{itemName(l.itemID)} ({l.itemID}) — {l.quantity} × {money(l.priceAtPurchase)} = {money(l.quantity * l.priceAtPurchase)}</div>
          ))}
        </td></tr>
      )}
    </>
  );
}

