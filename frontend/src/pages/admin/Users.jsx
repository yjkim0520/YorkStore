import { useEffect, useState } from 'react';
import { api } from '../../lib/api';
import { CARD_RE, maskCard } from '../../lib/format';

export default function Users({ customers, setCustomers, onViewOrders, show }) {
  const [editing, setEditing] = useState(null);
  return (
    <div className="card">
      <h2>User accounts</h2>
      <div className="table-wrap">
        <table>
          <thead><tr><th>ID</th><th>Name</th><th>Email</th><th>Role</th><th>Card</th><th>Actions</th></tr></thead>
          <tbody>
            {customers.map(c => (
              <tr key={c.id}>
                <td>{c.id}</td><td>{c.firstName} {c.lastName}</td><td>{c.email}</td><td>{c.role}</td><td>{maskCard(c.creditCard)}</td>
                <td className="row-actions">
                  <button className="small" onClick={() => setEditing(c)}>Edit</button>
                  <button className="small secondary" onClick={() => onViewOrders(c.id)}>Orders</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {editing && <EditUser customer={editing} show={show} onClose={() => setEditing(null)}
        onSaved={u => { setCustomers(list => list.map(c => (c.id === u.id ? u : c))); setEditing(null); }} />}
    </div>
  );
}

function EditUser({ customer, onClose, onSaved, show }) {
  const [f, setF] = useState({
    firstName: customer.firstName || '', lastName: customer.lastName || '', creditCard: customer.creditCard || '',
    street: '', province: '', country: '', zip: '', phone: '',
  });
  const [addressId, setAddressId] = useState(customer.addressID || null);
  const [loaded, setLoaded] = useState(!customer.addressID);
  const set = k => e => setF({ ...f, [k]: e.target.value });

  // load the current address once when the dialog opens
  useEffect(() => {
    if (!customer.addressID) return;
    api(`/api/addresses/${customer.addressID}`)
      .then(a => setF(prev => ({ ...prev, street: a.street || '', province: a.province || '', country: a.country || '', zip: a.zip || '', phone: a.phone || '' })))
      .catch(() => {})
      .finally(() => setLoaded(true));
  }, [customer.addressID]);

  const submit = async e => {
    e.preventDefault();
    if (f.creditCard && !CARD_RE.test(f.creditCard)) return show('Credit card number looks invalid', 'err');
    try {
      const updated = await api(`/api/customers/${customer.id}`, { method: 'PUT',
        body: { firstName: f.firstName.trim(), lastName: f.lastName.trim(), creditCard: f.creditCard || null } });
      const addr = { street: f.street, province: f.province, country: f.country, zip: f.zip, phone: f.phone || null };
      if (addressId) {
        await api(`/api/addresses/${addressId}`, { method: 'PUT', body: addr });
      } else if (f.street && f.province && f.country && f.zip) {
        const created = await api(`/api/addresses?customerId=${customer.id}`, { method: 'POST', body: addr });
        setAddressId(created.id);
        updated.addressID = created.id;
      }
      show('User updated.');
      onSaved(updated);
    } catch (err) { show(err.message, 'err'); }
  };

  return (
    <div className="modal-bg" onClick={onClose}>
      <form className="modal" onClick={e => e.stopPropagation()} onSubmit={submit}>
        <h2 style={{ marginTop: 0 }}>Edit user</h2>
        <div className="grid two">
          <div><label>First name</label><input required value={f.firstName} onChange={set('firstName')} /></div>
          <div><label>Last name</label><input required value={f.lastName} onChange={set('lastName')} /></div>
          <div><label>Email (read-only)</label><input disabled value={customer.email} /></div>
          <div><label>Credit card number</label><input inputMode="numeric" value={f.creditCard} onChange={set('creditCard')} /></div>
          <div><label>Street</label><input value={f.street} onChange={set('street')} disabled={!loaded} /></div>
          <div><label>Province</label><input value={f.province} onChange={set('province')} disabled={!loaded} /></div>
          <div><label>Country</label><input value={f.country} onChange={set('country')} disabled={!loaded} /></div>
          <div><label>Postal code</label><input value={f.zip} onChange={set('zip')} disabled={!loaded} /></div>
          <div><label>Phone</label><input value={f.phone} onChange={set('phone')} disabled={!loaded} /></div>
        </div>
        <p className="row-actions"><button type="submit">Save</button><button type="button" className="secondary" onClick={onClose}>Cancel</button></p>
      </form>
    </div>
  );
}
