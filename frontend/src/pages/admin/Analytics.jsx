import { useCallback, useEffect, useRef, useState } from 'react';
import { Bar, Doughnut, Line } from 'react-chartjs-2';
import {
  ArcElement, BarElement, CategoryScale, Chart as ChartJS, Legend, LineElement, LinearScale, PointElement, Tooltip,
} from 'chart.js';
import { api } from '../../lib/api';
import { money } from '../../lib/format';
import { loadOrderLines, summarize } from '../../lib/analytics';
import { downloadSalesPdf } from '../../lib/pdfReport';

ChartJS.register(ArcElement, BarElement, CategoryScale, Legend, LineElement, LinearScale, PointElement, Tooltip);

const PALETTE = ['#e31837', '#1f2430', '#f59e0b', '#2563eb', '#10b981', '#8b5cf6', '#ec4899', '#6b7280'];
const RED = '#e31837';

export default function Analytics({ items, customers }) {
  const [range, setRange] = useState({ startDate: '', endDate: '' });
  const [summary, setSummary] = useState(null);
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);
  const dayRef = useRef();
  const productRef = useRef();
  const categoryRef = useRef();

  const load = useCallback(async (r) => {
    setLoading(true);
    setError('');
    try {
      const q = new URLSearchParams(Object.entries(r).filter(([, v]) => v));
      const orders = await api('/api/admin/orders?' + q);              // server filters by date
      const lines = await loadOrderLines(orders);                       // line items for each order
      setSummary(summarize(orders, lines, items, customers));
    } catch (err) { setError(err.message); }
    finally { setLoading(false); }
  }, [items, customers]);

  useEffect(() => { load(range); /* eslint-disable-next-line react-hooks/exhaustive-deps */ }, [load]);

  const set = k => e => setRange(r => ({ ...r, [k]: e.target.value }));
  const all = () => { const empty = { startDate: '', endDate: '' }; setRange(empty); load(empty); };

  const pdf = () => {
    const snap = (ref, title) => {
      const c = ref.current;
      return c ? { title, image: c.toBase64Image('image/png', 1), width: c.canvas.width, height: c.canvas.height } : null;
    };
    const charts = [snap(dayRef, 'Revenue by day'), snap(productRef, 'Revenue by product'), snap(categoryRef, 'Revenue by category')].filter(Boolean);
    downloadSalesPdf(summary, range, charts);
  };

  const s = summary;
  return (
    <div className="card">
      <h2>Sales summary</h2>
      <div className="filters">
        <div><label>From</label><input type="date" value={range.startDate} onChange={set('startDate')} /></div>
        <div><label>To</label><input type="date" value={range.endDate} onChange={set('endDate')} /></div>
        <div className="row-actions">
          <button onClick={() => load(range)} disabled={loading}>{loading ? 'Loading…' : 'Update'}</button>
          <button className="secondary" onClick={all} disabled={loading}>All time</button>
          <button className="secondary" onClick={pdf} disabled={!s || loading}>Download PDF report</button>
        </div>
      </div>
      {error && <div className="msg show err">{error}</div>}

      {s && (
        <>
          <div className="kpis">
            {[['Revenue', money(s.revenue)], ['Orders', s.orderCount], ['Units sold', s.units], ['Avg. order', money(s.average)]].map(([l, v]) => (
              <div className="kpi" key={l}><div className="v">{v}</div><div className="l">{l}</div></div>
            ))}
          </div>
          {s.orderCount === 0 ? <p className="muted">No sales in this period.</p> : (
            <div className="charts">
              <Box title="Revenue by day">
                <Line ref={dayRef} options={opts(false)}
                  data={{ labels: s.byDay.map(d => d.date), datasets: [{ label: 'Revenue (CAD)', data: s.byDay.map(d => d.revenue), borderColor: RED, backgroundColor: RED, tension: 0.25 }] }} />
              </Box>
              <Box title="Revenue by product">
                <Bar ref={productRef} options={opts(false)}
                  data={{ labels: s.byProduct.map(p => p.name), datasets: [{ label: 'Revenue (CAD)', data: s.byProduct.map(p => p.revenue), backgroundColor: RED }] }} />
              </Box>
              <Box title="Revenue by category">
                <Doughnut ref={categoryRef} options={opts(true)}
                  data={{ labels: s.byCategory.map(c => c.category), datasets: [{ data: s.byCategory.map(c => c.revenue), backgroundColor: s.byCategory.map((_, i) => PALETTE[i % PALETTE.length]) }] }} />
              </Box>
              <Box title="Top customers">
                <Bar options={opts(false)}
                  data={{ labels: s.topCustomers.map(c => c.name), datasets: [{ label: 'Spent (CAD)', data: s.topCustomers.map(c => c.revenue), backgroundColor: '#1f2430' }] }} />
              </Box>
            </div>
          )}
        </>
      )}
    </div>
  );
}

const Box = ({ title, children }) => <div className="chart-box"><h3>{title}</h3>{children}</div>;
const opts = pie => ({ responsive: true, plugins: { legend: { display: pie } }, scales: pie ? {} : { y: { beginAtZero: true } } });
