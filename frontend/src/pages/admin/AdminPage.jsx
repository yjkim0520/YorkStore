// View K – Administrator / analytics page.
// Note: the existing backend does not enforce roles on /api/admin/**, so this check only hides the UI.
import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../../AuthContext.jsx';
import { api } from '../../lib/api';
import Msg, { useMsg } from '../../components/Msg.jsx';
import SalesHistory from './SalesHistory.jsx';
import Inventory from './Inventory.jsx';
import Users from './Users.jsx';
import Analytics from './Analytics.jsx';

const TABS = [['sales', 'Sales history'], ['inventory', 'Inventory'], ['users', 'Users'], ['analytics', 'Analytics & report']];

export default function AdminPage() {
  const { user } = useAuth();
  const [tab, setTab] = useState('sales');
  const [items, setItems] = useState([]);
  const [customers, setCustomers] = useState([]);
  const [salesCustomer, setSalesCustomer] = useState('');   // set by "Orders" button on the Users tab
  const [msg, show] = useMsg();
  const isAdmin = user?.role === 'ADMIN';

  const loadRefData = useCallback(async () => {
    try {
      const [i, c] = await Promise.all([api('/api/items'), api('/api/admin/customers')]);
      setItems(i);
      setCustomers(c);
    } catch (err) { show(err.message, 'err'); }
  }, [show]);

  useEffect(() => { if (isAdmin) loadRefData(); }, [isAdmin, loadRefData]);

  if (!isAdmin) {
    return (
      <div className="card">
        <h2>Admin access required</h2>
        <p>Please <Link to="/account">sign in</Link> with an administrator account.</p>
      </div>
    );
  }

  const viewOrdersOf = id => { setSalesCustomer(String(id)); setTab('sales'); };

  return (
    <>
      <Msg msg={msg} />
      <div className="tabs">
        {TABS.map(([key, label]) => (
          <button key={key} className={tab === key ? 'active' : ''} onClick={() => setTab(key)}>{label}</button>
        ))}
      </div>
      {tab === 'sales' && <SalesHistory key={salesCustomer} items={items} customers={customers} initialCustomer={salesCustomer} show={show} />}
      {tab === 'inventory' && <Inventory items={items} setItems={setItems} show={show} />}
      {tab === 'users' && <Users customers={customers} setCustomers={setCustomers} onViewOrders={viewOrdersOf} show={show} />}
      {tab === 'analytics' && <Analytics items={items} customers={customers} />}
    </>
  );
}
