import { useRef, useState } from 'react';
import { api } from '../../lib/api';
import { money } from '../../lib/format';
import { imageToUrl, usesDataUrls } from '../../lib/imageUpload';

const LOW_STOCK = 10;
const EMPTY = { itemID: '', name: '', category: '', brand: '', price: '', quantity: '', description: '' };
const WIDEN_HINT = ' (If the error mentions "data too long", widen the Item.imageUrl column – see the README.)';

export default function Inventory({ items, setItems, show }) {
  const [f, setF] = useState(EMPTY);
  const [file, setFile] = useState(null);
  const [preview, setPreview] = useState('');
  const fileRef = useRef();
  const set = k => e => setF({ ...f, [k]: e.target.value });
  const hint = usesDataUrls ? WIDEN_HINT : '';

  const pickFile = e => {
    const chosen = e.target.files[0] || null;
    setFile(chosen);
    setPreview(chosen ? URL.createObjectURL(chosen) : '');
  };

  const addItem = async e => {
    e.preventDefault();
    const price = parseFloat(f.price), quantity = parseInt(f.quantity, 10);
    if (!(price >= 0) || !Number.isInteger(quantity) || quantity < 0) return show('Enter a valid price and quantity', 'err');
    try {
      const imageUrl = file ? await imageToUrl(file) : null;
      const created = await api('/api/admin/items', { method: 'POST', body: {
        itemID: f.itemID.trim(), name: f.name.trim(), category: f.category.trim(), brand: f.brand.trim(),
        description: f.description, price, quantity, imageUrl,
      } });
      setItems(list => [...list, created]);
      setF(EMPTY); setFile(null); setPreview('');
      if (fileRef.current) fileRef.current.value = '';
      show(`Added ${created.name}.`);
    } catch (err) { show(err.message + (file ? hint : ''), 'err'); }
  };

  return (
    <>
      <form className="card" onSubmit={addItem}>
        <h2>Add a new item</h2>
        <div className="grid two">
          <div><label>Item ID</label><input required maxLength={20} placeholder="e.g. b002" value={f.itemID} onChange={set('itemID')} /></div>
          <div><label>Name</label><input required maxLength={100} value={f.name} onChange={set('name')} /></div>
          <div><label>Category</label><input required maxLength={60} value={f.category} onChange={set('category')} /></div>
          <div><label>Brand</label><input required maxLength={60} value={f.brand} onChange={set('brand')} /></div>
          <div><label>Price (CAD)</label><input type="number" min="0" step="0.01" required value={f.price} onChange={set('price')} /></div>
          <div><label>Quantity in stock</label><input type="number" min="0" step="1" required value={f.quantity} onChange={set('quantity')} /></div>
        </div>
        <div style={{ marginTop: 12 }}><label>Description</label><textarea required value={f.description} onChange={set('description')} /></div>
        <div style={{ marginTop: 12 }}>
          <label>Product image</label>
          <input ref={fileRef} type="file" accept="image/jpeg,image/png,image/gif,image/webp" onChange={pickFile} />
          {preview && <img className="preview" src={preview} alt="Preview" />}
        </div>
        <p><button type="submit">Add item</button></p>
      </form>

      <div className="card">
        <h2>Current inventory</h2>
        <div className="table-wrap">
          <table>
            <thead><tr><th></th><th>ID</th><th>Name</th><th>Category / brand</th><th>Price</th><th>Stock</th><th>Actions</th></tr></thead>
            <tbody>
              {items.map(it => <ItemRow key={it.itemID} item={it} hint={hint}
                onSaved={saved => setItems(list => list.map(x => (x.itemID === saved.itemID ? saved : x)))} show={show} />)}
            </tbody>
          </table>
        </div>
      </div>
    </>
  );
}

function ItemRow({ item, onSaved, show, hint }) {
  const [qty, setQty] = useState(String(item.quantity));
  const [price, setPrice] = useState(String(item.price));
  const fileRef = useRef();
  const url = `/api/admin/items/${encodeURIComponent(item.itemID)}`;

  const save = async () => {
    const quantity = parseInt(qty, 10), p = parseFloat(price);
    if (!Number.isInteger(quantity) || quantity < 0 || !(p >= 0)) return show('Enter a valid price and quantity', 'err');
    try { onSaved(await api(url, { method: 'PUT', body: { quantity, price: p } })); show(`${item.name} updated.`); }
    catch (err) { show(err.message, 'err'); }
  };

  const changeImage = async e => {
    const file = e.target.files[0];
    e.target.value = '';
    if (!file) return;
    try {
      const imageUrl = await imageToUrl(file);
      onSaved(await api(url, { method: 'PUT', body: { imageUrl } }));
      show(`Image for ${item.name} changed.`);
    } catch (err) { show(err.message + hint, 'err'); }
  };

  return (
    <tr>
      <td><img className="thumb" alt="" src={item.imageUrl || undefined} /></td>
      <td>{item.itemID}</td>
      <td>{item.name}</td>
      <td>{item.category} / {item.brand}</td>
      <td><input type="number" min="0" step="0.01" style={{ width: 90 }} value={price} onChange={e => setPrice(e.target.value)} /> <span className="muted">{money(item.price)}</span></td>
      <td><input type="number" min="0" step="1" style={{ width: 80 }} value={qty} onChange={e => setQty(e.target.value)} /> {item.quantity < LOW_STOCK && <span className="low">low</span>}</td>
      <td className="row-actions">
        <button className="small" onClick={save}>Save</button>
        <button className="small secondary" onClick={() => fileRef.current.click()}>Change image</button>
        <input ref={fileRef} type="file" className="hidden" accept="image/jpeg,image/png,image/gif,image/webp" onChange={changeImage} />
      </td>
    </tr>
  );
}
