// View J – Registration / account view: sign in, register, sign out, maintain profile, purchase history.
import { useEffect, useState } from 'react';
import { useAuth } from '../AuthContext.jsx';
import { api } from '../lib/api';
import { CARD_RE, EMAIL_RE, fmtDate, money } from '../lib/format';
import Msg, { useMsg } from '../components/Msg.jsx';

export default function AccountPage() {
  const { user } = useAuth();
  const [msg, show] = useMsg();
  return (
    <>
      <Msg msg={msg} />
      {user ? <Profile show={show} /> : <GuestForms show={show} />}
    </>
  );
}

/* ---------- logged out: sign in / register ---------- */
function GuestForms({ show }) {
  const [tab, setTab] = useState('login');
  return (
    <>
      <div className="tabs">
        <button className={tab === 'login' ? 'active' : ''} onClick={() => setTab('login')}>Sign in</button>
        <button className={tab === 'register' ? 'active' : ''} onClick={() => setTab('register')}>Register</button>
      </div>
      {tab === 'login' ? <LoginForm show={show} /> : <RegisterForm show={show} />}
    </>
  );
}

function LoginForm({ show }) {
  const { login } = useAuth();
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const submit = async e => {
    e.preventDefault();
    try { await login(email, password); } catch (err) { show(err.message, 'err'); }
  };
  return (
    <form className="card" onSubmit={submit}>
      <h2>Sign in</h2>
      <div className="grid two">
        <Field label="Email"><input type="email" required autoComplete="username" value={email} onChange={e => setEmail(e.target.value)} /></Field>
        <Field label="Password"><input type="password" required autoComplete="current-password" value={password} onChange={e => setPassword(e.target.value)} /></Field>
      </div>
      <p><button type="submit">Sign in</button></p>
    </form>
  );
}

const EMPTY_REGISTER = { firstName: '', lastName: '', email: '', password: '', creditCard: '', street: '', province: '', country: 'Canada', zip: '', phone: '' };

function RegisterForm({ show }) {
  const { login } = useAuth();
  const [f, setF] = useState(EMPTY_REGISTER);
  const set = k => e => setF({ ...f, [k]: e.target.value });

  const submit = async e => {
    e.preventDefault();
    if (!EMAIL_RE.test(f.email.trim())) return show('Please enter a valid email', 'err');
    if (f.password.length < 8) return show('Password must be at least 8 characters', 'err');
    if (f.creditCard && !CARD_RE.test(f.creditCard)) return show('Credit card number looks invalid', 'err');
    try {
      // 1) create the account  2) create the address and link it to the new customer  3) sign in
      const created = await api('/api/auth/register', { method: 'POST', body: {
        firstName: f.firstName.trim(), lastName: f.lastName.trim(), email: f.email.trim(),
        password: f.password, creditCard: f.creditCard || null,
      } });
      await api(`/api/addresses?customerId=${created.id}`, { method: 'POST', body: {
        street: f.street, province: f.province, country: f.country, zip: f.zip, phone: f.phone || null,
      } });
      await login(f.email, f.password);
    } catch (err) { show(err.message, 'err'); }
  };

  return (
    <form className="card" onSubmit={submit}>
      <h2>Create an account</h2>
      <div className="grid two">
        <Field label="First name"><input required value={f.firstName} onChange={set('firstName')} /></Field>
        <Field label="Last name"><input required value={f.lastName} onChange={set('lastName')} /></Field>
        <Field label="Email"><input type="email" required autoComplete="username" value={f.email} onChange={set('email')} /></Field>
        <Field label="Password (min. 8 characters)"><input type="password" required minLength={8} autoComplete="new-password" value={f.password} onChange={set('password')} /></Field>
        <Field label="Credit card number"><input inputMode="numeric" placeholder="4532-1111-2222-3333" value={f.creditCard} onChange={set('creditCard')} /></Field>
      </div>
      <h2 style={{ marginTop: 16 }}>Shipping address</h2>
      <AddressFields f={f} set={set} />
      <p><button type="submit">Create account</button></p>
    </form>
  );
}

/* ---------- logged in: profile + purchase history ---------- */
function Profile({ show }) {
  const { user, setUser } = useAuth();
  const [f, setF] = useState(null);
  const [addressId, setAddressId] = useState(null);
  const set = k => e => setF({ ...f, [k]: e.target.value });

  useEffect(() => {
    let alive = true;
    (async () => {
      try {
        const fresh = await api(`/api/customers/${user.id}`);
        let addr = {};
        if (fresh.addressID) addr = await api(`/api/addresses/${fresh.addressID}`).catch(() => ({}));
        if (!alive) return;
        setUser(fresh);
        setAddressId(fresh.addressID || null);
        setF({
          firstName: fresh.firstName || '', lastName: fresh.lastName || '', email: fresh.email || '',
          creditCard: fresh.creditCard || '', password: '',
          street: addr.street || '', province: addr.province || '', country: addr.country || '', zip: addr.zip || '', phone: addr.phone || '',
        });
      } catch (err) { show(err.message, 'err'); }
    })();
    return () => { alive = false; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user.id]);

  if (!f) return <p className="muted">Loading profile…</p>;

  const submit = async e => {
    e.preventDefault();
    if (f.creditCard && !CARD_RE.test(f.creditCard)) return show('Credit card number looks invalid', 'err');
    if (f.password && f.password.length < 8) return show('Password must be at least 8 characters', 'err');
    try {
      const body = { firstName: f.firstName.trim(), lastName: f.lastName.trim(), creditCard: f.creditCard || null };
      if (f.password) body.password = f.password;
      const updated = await api(`/api/customers/${user.id}`, { method: 'PUT', body });
      const addr = { street: f.street, province: f.province, country: f.country, zip: f.zip, phone: f.phone || null };
      if (addressId) {
        await api(`/api/addresses/${addressId}`, { method: 'PUT', body: addr });
      } else {
        const created = await api(`/api/addresses?customerId=${user.id}`, { method: 'POST', body: addr });
        setAddressId(created.id);
        updated.addressID = created.id;
      }
      setUser(updated);
      setF({ ...f, password: '' });
      show('Profile saved.');
    } catch (err) { show(err.message, 'err'); }
  };

  return (
    <>
      <form className="card" onSubmit={submit}>
        <h2>My profile</h2>
        <div className="grid two">
          <Field label="First name"><input required value={f.firstName} onChange={set('firstName')} /></Field>
          <Field label="Last name"><input required value={f.lastName} onChange={set('lastName')} /></Field>
          <Field label="Email (cannot be changed)"><input disabled value={f.email} /></Field>
          <Field label="Credit card number"><input inputMode="numeric" value={f.creditCard} onChange={set('creditCard')} /></Field>
          <Field label="New password (leave empty to keep)"><input type="password" minLength={8} autoComplete="new-password" value={f.password} onChange={set('password')} /></Field>
        </div>
        <h2 style={{ marginTop: 16 }}>Shipping address</h2>
        <AddressFields f={f} set={set} />
        <p><button type="submit">Save changes</button></p>
      </form>
      <OrderHistory customerId={user.id} show={show} />
    </>
  );
}

function OrderHistory({ customerId, show }) {
  const [orders, setOrders] = useState(null);
  const [names, setNames] = useState({});
  const [open, setOpen] = useState({});            // orderId -> its line items

  useEffect(() => {
    (async () => {
      try {
        const [list, items] = await Promise.all([api(`/api/customers/${customerId}/orders`), api('/api/items')]);
        setOrders([...list].sort((a, b) => String(b.dateOfPurchase).localeCompare(String(a.dateOfPurchase))));
        setNames(Object.fromEntries(items.map(i => [i.itemID, i.name])));
      } catch (err) { show(err.message, 'err'); }
    })();
  }, [customerId, show]);

  const toggle = async id => {
    if (open[id]) return setOpen(({ [id]: _drop, ...rest }) => rest);
    try {
      const res = await api(`/api/orders/${id}`);
      setOpen(o => ({ ...o, [id]: res.items }));
    } catch (err) { show(err.message, 'err'); }
  };

  return (
    <div className="card">
      <h2>Purchase history</h2>
      {orders && orders.length === 0 && <p className="muted">You have not placed any orders yet.</p>}
      {orders && orders.length > 0 && (
        <div className="table-wrap">
          <table>
            <thead><tr><th>Order</th><th>Date</th><th>Total</th><th>Status</th><th>Shipped to</th></tr></thead>
            <tbody>
              {orders.map(o => (
                <FragmentRow key={o.id} onClick={() => toggle(o.id)}
                  cells={[`#${o.id}`, fmtDate(o.dateOfPurchase), money(o.totalAmount), o.status, o.shippingAddress]}
                  detail={open[o.id] && open[o.id].map(i => `${names[i.itemID] || i.itemID} × ${i.quantity} @ ${money(i.priceAtPurchase)}`)} />
              ))}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}

function FragmentRow({ cells, detail, onClick }) {
  return (
    <>
      <tr className="clickable" onClick={onClick}>{cells.map((c, i) => <td key={i}>{c}</td>)}</tr>
      {detail && <tr className="detail"><td colSpan={cells.length}>{detail.map((l, i) => <div key={i}>{l}</div>)}</td></tr>}
    </>
  );
}

/* ---------- shared bits ---------- */
function Field({ label, children }) {
  return <div><label>{label}</label>{children}</div>;
}

function AddressFields({ f, set }) {
  return (
    <div className="grid two">
      <Field label="Street"><input required value={f.street} onChange={set('street')} /></Field>
      <Field label="Province"><input required value={f.province} onChange={set('province')} /></Field>
      <Field label="Country"><input required value={f.country} onChange={set('country')} /></Field>
      <Field label="Postal code"><input required value={f.zip} onChange={set('zip')} /></Field>
      <Field label="Phone"><input value={f.phone} onChange={set('phone')} /></Field>
    </div>
  );
}
