
import { useState } from 'react';
import '../App.css';
import { useEffect } from 'react';
import { api } from '../lib/api.js';
import { useAuth } from '../AuthContext.jsx';
import { useNavigate } from 'react-router-dom';

const featuredProductNames = ['Classic Hoodie', 'Little Prince'];

function App() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();

  const [search, setSearch] = useState('');
  const [activeCategory, setActiveCategory] = useState('All Products');
  const [sortOption, setSortOption] = useState('default');
  const [activeBrand, setActiveBrand] = useState('All Brands');
  const [cart, setCart] = useState([]);
  const [cartOwnerId, setCartOwnerId] = useState(null);
  const [selectedProduct, setSelectedProduct] = useState(null);
  const [wishlist, setWishlist] = useState([]);
  const [wishlistLoading, setWishlistLoading] = useState(false);
  const [showWishlist, setShowWishlist] = useState(false);
  const [wishlistMessage, setWishlistMessage] = useState('');
  const [quantity, setQuantity] = useState(1);
  const [cartMessage, setCartMessage] = useState('');
  const [showCart, setShowCart] = useState(false);
  const [showCheckout, setShowCheckout] = useState(false);
  const [orderMessage, setOrderMessage] = useState('');
  const [products, setProducts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [customerAddress, setCustomerAddress] = useState(null);
  const [shippingAddress, setShippingAddress] = useState('');
  const [addressLoading, setAddressLoading] = useState(false);
  const [shippingFields, setShippingFields] = useState({street: '', province: '', country: '', zip: ''});
  const [billingCard, setBillingCard] = useState('');
  const [isSubmittingOrder, setIsSubmittingOrder] = useState(false);
  const [orderConfirmation, setOrderConfirmation] = useState(null);

  useEffect(() => {
    async function loadProducts() {
        try {
            const data = await api('/api/items');

            const formattedProducts = data.map((item) => ({
                id: item.itemID,
                name: item.name,
                brand: item.brand,
                category: item.category,
                price: Number(item.price),
                stock: item.quantity,
                description: item.description,
                image: item.imageUrl
            }));

            setProducts(formattedProducts);
        } catch (err) {
            setError(err.message);
        } finally {
            setLoading(false);
        }
    }

    loadProducts();
  }, []);

  useEffect(() => {
    async function loadWishlist() {
        if (!user?.id) {
            setWishlist([]);
            return;
        }

        if (products.length === 0) return;

        setWishlistLoading(true);

        try {
            const wishlistItems = await api(`/api/wishlist/${user.id}`);

            const savedProducts = wishlistItems
              .map((wishlistItem) =>
                products.find(
                    (product) => String(product.id) === String(wishlistItem.itemID)
                )
              )
              .filter(Boolean);

            setWishlist(savedProducts);
        } catch (err) {
            console.error('Unable to load wishlist:', err);
            setWishlist([]);
        } finally {
            setWishlistLoading(false);
        }
    }
    loadWishlist();
  }, [user?.id, products]);

  useEffect(() => {
    async function loadCustomerAddress() {
        if (!user?.id) {
            setCustomerAddress(null);
            return;
        }

        setAddressLoading(true);

        try {
            const customer = await api(`/api/customers/${user.id}`);

            setBillingCard(customer.creditCard || '');

            if (customer.addressID) {
                const address = await api(`/api/addresses/${customer.addressID}`);
                setCustomerAddress(address);

                setShippingFields({
                    street: address.street || '',
                    province: address.province || '',
                    country: address.country || '',
                    zip: address.zip || ''
                });
            } else {
                setCustomerAddress(null);
                setShippingFields({street: '', province: '', country: '', zip: ''});
            }
        } catch (err) {
            console.error('Unable to load saved address:', err);
            setCustomerAddress(null);
        } finally {
            setAddressLoading(false);
        }
    }

    loadCustomerAddress();
  }, [user?.id]);

  useEffect(() => {
    if (!user?.id) return;
    if (cartOwnerId !== user.id) return;

    localStorage.setItem(
        `yorkstore-cart-${user.id}`,
        JSON.stringify(cart)
    );
  }, [cart, cartOwnerId, user?.id]);

  useEffect(() => {
    if (!user?.id) {
        setCartOwnerId(null);
        setCart([]);
        return;
    }

    const savedCart = localStorage.getItem(
        `yorkstore-cart-${user.id}`
    );

    setCart(savedCart ? JSON.parse(savedCart) : []);
    setCartOwnerId(user.id);
  }, [user?.id]);

  const categories = [
    'All Products', 'Featured', ...new Set(
        products.map((product) => product.category).filter(Boolean)
    )
  ];

  const brands = [
    'All Brands',
    ...new Set(
        products.map((product) => product.brand).filter(Boolean)
    )
  ];

  const filteredProducts = products.filter((product) => {
    const matchesSearch = product.name.toLowerCase().includes(search.toLowerCase()) ||
        product.brand.toLowerCase().includes(search.toLowerCase());

    const matchesCategory = activeCategory === 'All Products' ||
        (activeCategory === 'Featured' ? featuredProductNames.includes(product.name)
            : product.category === activeCategory);

    const matchesBrand = activeBrand === 'All Brands' ||
        product.brand === activeBrand;
    
    return matchesSearch && matchesCategory && matchesBrand;
  });

  const sortedProducts = [...filteredProducts].sort((a, b) => {
    switch (sortOption) {
        case 'price-low':
            return a.price - b.price;
        
        case 'price-high':
            return b.price - a.price;

        case 'name-az':
            return a.name.localeCompare(b.name);

        case 'name-za':
            return b.name.localeCompare(a.name);

        default:
            return 0;
    }
  });

  function openProduct(product) {
    setSelectedProduct(product);
    setQuantity(1);
    setCartMessage('');
    setShowCart(false);
    window.scrollTo(0, 0);
  }

  function addToCart(product, amount = 1) {
    if (!product || product.stock === 0) return;

    const existingProduct = cart.find(
      (item) => item.id === product.id
    );

    const alreadyInCart = existingProduct
      ? existingProduct.quantity
      : 0;

    const available = product.stock - alreadyInCart;
    const quantityToAdd = Math.min(amount, available);

    if (quantityToAdd <= 0) {
      setCartMessage('Sorry, you have already added all available stock!');
      return;
    }

    setCart((currentCart) => {
      const existing = currentCart.find(
        (item) => item.id === product.id
      );

      if (existing) {
        return currentCart.map((item) =>
          item.id === product.id
            ? {
                ...item,
                quantity: item.quantity + quantityToAdd
              }
            : item
        );
      }

      return [
        ...currentCart,
        { ...product, quantity: quantityToAdd }
      ];
    });

    if (quantityToAdd < amount) {
      setCartMessage(
        `Only ${quantityToAdd} additional item(s) could be added because of limited stock.`
      );
    } else {
      setCartMessage(`${quantityToAdd} item(s) added to your cart!`);
    }
  }

  async function toggleWishlist(product) {
    if (!user?.id) {
        setWishlistMessage('Please sign in to use your wishlist.');
        return;
    }

    const alreadySaved = wishlist.some(
        (item) => String(item.id) === String(product.id)
    );

    try {
        if (alreadySaved) {
            await api(`/api/wishlist/${user.id}/${product.id}`, {
                method: 'DELETE'
            });

            setWishlist((current) =>
                current.filter((item) => String(item.id) !== String(product.id))
            );

            setWishlistMessage('Item removed from your wishlist.');
        } else {
            await api('/api/wishlist', {
                method: 'POST',
                body: {
                    customerID: user.id,
                    itemID: String(product.id)
                }
            });

            setWishlist((current) => [...current, product]);
            setWishlistMessage('Item added to your wishlist!');
        }
    } catch (err) {
        setWishlistMessage(err.message);
    }
  }

  async function handleConfirmOrder() {
    if (!user?.id) {
        setOrderMessage('Please sign in before placing your order.');
        return;
    }
    if (cart.length === 0) {
        setOrderMessage('Your cart is empty.');
        return;
    }
    const shippingAddress = [
        shippingFields.street,
        shippingFields.province,
        shippingFields.country,
        shippingFields.zip
    ].join(', ');

    if (Object.values(shippingFields).some((field) => !field.trim())) {
        setOrderMessage('Please complete all shipping address fields.');
        return;
    }

    if (!billingCard.trim()) {
        setOrderMessage('Please enter your billing credit card information.');
        return;
    }

    setIsSubmittingOrder(true);
    setOrderMessage('');

    try {
        const data = await api('/api/orders', {
            method: 'POST',
            body: {
                customerID: user.id,
                shippingAddress: shippingAddress,
                items: cart.map((item) => ({
                    itemID: String(item.id),
                    quantity: item.quantity
                }))
            }
        });

        setOrderConfirmation({
            order: data.order,
            items: [...cart]
        });

        //Refresh inventory counter after a purchase so stock updates without having to refresh site
        const updatedItems = await api('/api/items');

        const updatedProducts = updatedItems.map((item) => ({
          id: item.itemID,
          name: item.name,
          brand: item.brand,
          category: item.category,
          price: Number(item.price),
          stock: item.quantity,
          description: item.description,
          image: item.imageUrl
        }));

        setProducts(updatedProducts);

        setCart([]);
        setOrderMessage('');
    } catch (err) {
        setOrderMessage(err.message);
    } finally {
        setIsSubmittingOrder(false);
    }
  }

  const cartItemCount = cart.reduce(
    (total, item) => total + item.quantity,
    0
  );

  const cartSubtotal = cart.reduce(
    (total, item) => total + item.price * item.quantity,
    0
  );

  function goToShop() {
    setShowCart(false);
    setShowCheckout(false);
    setShowWishlist(false);
    setSelectedProduct(null);
    setOrderConfirmation(null);
    setOrderMessage('');
    window.scrollTo(0, 0);
  }

  return (
    <div className="store">

      {/* Navigation */}
      <header className="navbar">
        <div className="logo" onClick={goToShop}>
          York<span>Store</span>
        </div>

        <nav className="nav-links">
          <a href="#home" onClick={goToShop}>Home</a>
          <a href="#products" onClick={goToShop}>Shop</a>
          <a href="#categories" onClick={goToShop}>Categories</a>
        </nav>

        <div className="nav-actions">

          <input
            type="text"
            placeholder="Search products..."
            value={search}
            onChange={(e) => {
              setSearch(e.target.value);
              setSelectedProduct(null);
              setShowCart(false);
            }}
          />

          <button
            className="cart-button"
            onClick={() => {
              setShowWishlist(false);
              setShowCart(true);
              setSelectedProduct(null);
              window.scrollTo(0, 0);
            }}
          >
            Cart ({cartItemCount})
          </button>

          <button
            className="cart-button"
            onClick={() => {
              setShowWishlist(true);
              setShowCart(false);
              setSelectedProduct(null);
              setShowCheckout(false);
              window.scrollTo(0, 0);
            }}
          >
            ♥ Wishlist ({wishlist.length})
          </button>

          <button
            className="account-button"
            onClick={() => navigate('/account')}
          >
            Account
          </button>

          {user && (
            <button className="secondary" onClick={logout}>
              Sign Out
            </button>
          )}
        </div>
      </header>

      {/* PRODUCT LOADING AND ERROR STATES */}
      {loading ? (
        <section className="section">
            <p>Loading products...</p>
        </section>
      ) : error ? (
        <section className="section">
            <p>Unable to load products: {error}</p>
        </section>
      ) : orderConfirmation ? (
        <section className="product-details section confirmation-page">

            <div className="section-heading">
                <div>
                    <p className="eyebrow">ORDER COMPLETE</p>
                    <h2>Thank You for Your Order!</h2>
                    <p>Your order has been successfully placed.</p>
                </div>
            </div>

            <h3>Order Number: {orderConfirmation.order.id}</h3>

            <h3>Items Purchased</h3>

            {orderConfirmation.items.map((item) => (
                <div key={item.id}>
                    <p>
                        {item.name} x {item.quantity}
                        {' - '}
                        ${(item.price * item.quantity).toFixed(2)}
                    </p>
                </div>
            ))}

            <h3>
                Total Paid: $
                {Number(orderConfirmation.order.totalAmount).toFixed(2)}
            </h3>

            <button
                className="checkout-button"
                onClick={() => {
                    setOrderConfirmation(null);
                    setShowCheckout(false);
                    setShowCart(false);
                    window.scrollTo(0, 0);
                }}
            >
                Continue Shopping
            </button>
        </section>
      ) : showCheckout ? (
        <section className="product-details section checkout-page">
            <button
                className="back-button"
                onClick={() => {
                    setShowCheckout(false);
                    setShowCart(true);
                    window.scrollTo(0,0);
                }}
            >
                ← Back to Cart
            </button>

            <div className="section-heading">
                <div>
                    <p className="eyebrow">ALMOST THERE</p>
                    <h2>Checkout</h2>
                </div>
            </div>

            {!user ? (

                <div>
                    <p>Please sign in to continue with your purchase.</p>
                    <button
                        className="checkout-button"
                        onClick={() => navigate('/account')}
                    >
                        Sign In / Create Account
                    </button>
                </div>
            ) : (

                <>
                    <h3>Shipping Information</h3>

                    {addressLoading ? (
                        <p>Loading your saved address...</p>
                    ) : (
                        <div className="shipping-fields">
                            <label>
                                Street Address
                                <input
                                    type="text"
                                    value={shippingFields.street}
                                    onChange={(e) =>
                                        setShippingFields({
                                            ...shippingFields,
                                            street: e.target.value
                                        })
                                    }
                                    placeholder="Street address"
                                />
                            </label>

                            <label>
                                Province
                                <input
                                    type="text"
                                    value={shippingFields.province}
                                    onChange={(e) =>
                                        setShippingFields({
                                            ...shippingFields,
                                            province: e.target.value
                                        })
                                    }
                                    placeholder="Province"
                                />
                            </label>

                            <label>
                                Country
                                <input
                                    type="text"
                                    value={shippingFields.country}
                                    onChange={(e) =>
                                        setShippingFields({
                                            ...setShippingFields,
                                            country: e.target.value
                                        })
                                    }
                                    placeholder="Country"
                                />
                            </label>

                            <label>
                                Postal Code
                                <input
                                    type="text"
                                    value={shippingFields.zip}
                                    onChange={(e) =>
                                        setShippingFields({
                                            ...shippingFields,
                                            zip: e.target.value
                                        })
                                    }
                                    placeholder="Postal code"
                                />
                            </label>
                        </div>
                    )}
                        <h3>Billing Information</h3>

                        <div className="shipping-fields">
                            <label>
                                Credit Card Number
                                <input
                                    type="text"
                                    inputMode="numeric"
                                    value={billingCard}
                                    onChange={(e) => setBillingCard(e.target.value)}
                                    placeholder="Enter credit card number"
                                    required
                                />
                            </label>
                        </div>

                        <p>You can use your saved card or enter a temporary card for this order.</p>

                    <h3>Order Summary</h3>

                    {cart.map((item) => (
                        <div key={item.id}>
                            <p>
                                {item.name} x {item.quantity}
                                {' - '}
                                ${(item.price * item.quantity).toFixed(2)}
                            </p>
                        </div>
                    ))}

                    <h3>Subtotal: ${cartSubtotal.toFixed(2)}</h3>

                    {orderMessage && (
                        <p
                            style={{
                                color: '#b91c1c',
                                backgroundColor: '#fef2f2',
                                border: '1px solid #fecaca',
                                borderRadius: '8px',
                                padding: '12px 16px',
                                fontWeight: 600,
                                margin: '12px 0'
                            }}
                        >
                            {orderMessage}
                        </p>
                    )}

                    <button
                        className="checkout-button"
                        onClick={handleConfirmOrder}
                        disabled={isSubmittingOrder || cart.length === 0}
                    >
                        {isSubmittingOrder ? 'Processing Order...' : 'Confirm Order'}
                    </button>
                </>
            )}
        </section>
      ) : showWishlist ? (
        <section className="product-details section">
            <button
                className="back-button"
                onClick={() => {
                    setShowWishlist(false);
                    window.scrollTo(0, 0);
                }}
            >
                ← Continue Shopping
            </button>

            <div className="section-heading">
                <div>
                    <p className="eyebrow">YOUR FAVOURITES</p>
                    <h2>My Wishlist</h2>
                </div>

                <span className="product-count">
                    {wishlist.length} items
                </span>
            </div>

            {wishlistMessage === 'Item removed from your wishlist.' && (
                <p>{wishlistMessage}</p>
            )}

            {wishlistLoading ? (
                <p>Loading your wishlist...</p>
            ) : wishlist.length === 0 ? (
                <div className="empty-cart">
                    <h3>Your wishlist is empty</h3>
                    <p>Save products you love by clicking the heart button.</p>
                </div>
            ) : (
                <div className="cart-items">
                    {wishlist.map((product) => (
                        <div className="cart-item" key={product.id}>
                            <img src={product.image} alt={product.name} />

                            <div className="cart-item-info">
                                <h3>{product.name}</h3>
                                <p>{product.brand}</p>
                                <strong>${product.price.toFixed(2)}</strong>

                                <button
                                    className="view-details-button"
                                    onClick={() => {
                                        setShowWishlist(false);
                                        openProduct(product);
                                    }}
                                >
                                    View Details
                                </button>
                            </div>

                            <div className="cart-item-total">
                                <button
                                    className="remove-button"
                                    onClick={() => toggleWishlist(product)}
                                >
                                    Remove
                                </button>
                            </div>
                        </div>
                    ))}
                </div>
            )}
        </section>
      ) : showCart ? (
        <section className="product-details section">

          <button
            className="back-button"
            onClick={goToShop}
          >
            ← Continue Shopping
          </button>

          <div className="section-heading">
            <div>
              <p className="eyebrow">YOUR SELECTIONS</p>
              <h2>Shopping Cart</h2>
            </div>

            <span className="product-count">
              {cartItemCount} items
            </span>
          </div>

          {cart.length === 0 ? (

            <div className="empty-cart">
              <h3>Your cart is empty</h3>
              <p>Browse our store and add something you like!</p>

              <button
                className="details-add-button"
                onClick={goToShop}
              >
                Browse Products
              </button>
            </div>

          ) : (

            <>
              <div className="cart-items">
                {cart.map((item) => (
                  <div className="cart-item" key={item.id}>

                    <img src={item.image} alt={item.name} />

                    <div className="cart-item-info">
                      <h3>{item.name}</h3>
                      <p>{item.brand}</p>

                      {item.quantity >= item.stock ? (
                        <p className="low-stock-message">You've added all available stock</p>
                      ) : item.stock - item.quantity <= 3 ? (
                        <p className="low-stock-message">Almost gone!</p>
                      ) : null}
                      <strong>${item.price.toFixed(2)}</strong>

                      <div className="cart-quantity">
                        <button
                          onClick={() =>
                            setCart((currentCart) =>
                              currentCart
                                .map((product) =>
                                  product.id === item.id
                                    ? {
                                        ...product,
                                        quantity: product.quantity - 1
                                      }
                                    : product
                                )
                                .filter((product) => product.quantity > 0)
                            )
                          }
                        >
                          -
                        </button>

                        <span>{item.quantity}</span>

                        <button
                          disabled={item.quantity >= item.stock}
                          onClick={() =>
                            setCart((currentCart) =>
                              currentCart.map((product) =>
                                product.id === item.id
                                  ? {
                                      ...product,
                                      quantity: product.quantity + 1
                                    }
                                  : product
                              )
                            )
                          }
                        >
                          +
                        </button>
                      </div>
                    </div>

                    <div className="cart-item-total">
                      <strong>
                        ${(item.price * item.quantity).toFixed(2)}
                      </strong>

                      <button
                        className="remove-button"
                        onClick={() =>
                          setCart((currentCart) =>
                            currentCart.filter(
                              (product) => product.id !== item.id
                            )
                          )
                        }
                      >
                        Remove
                      </button>
                    </div>

                  </div>
                ))}
              </div>

              <div className="cart-summary">
                <div className="cart-subtotal">
                  <span>Subtotal</span>
                  <strong>${cartSubtotal.toFixed(2)}</strong>
                </div>

                <p>Shipping and taxes calculated at checkout.</p>

                <button
                  className="checkout-button"
                  onClick={() => {
                    setShowCheckout(true);
                    setShowCart(false);
                    setOrderMessage('');
                    window.scrollTo(0, 0);
                  }}
                >
                  Proceed to Checkout
                </button>
              </div>
            </>

          )}

        </section>

      ) : selectedProduct ? (

        /* PRODUCT DETAILS VIEW */
        <section className="product-details section">

          <button
            className="back-button"
            onClick={() => {
              setSelectedProduct(null);
              setCartMessage('');
            }}
          >
            ← Back to Products
          </button>

          <div className="details-container">

            <div className="details-image">
              <img
                src={selectedProduct.image}
                alt={selectedProduct.name}
              />
            </div>

            <div className="details-info">

              <p className="product-category">
                {selectedProduct.category}
              </p>

              <h1>{selectedProduct.name}</h1>

              <p className="details-brand">
                Brand: {selectedProduct.brand}
              </p>

              <button
                type="button"
                className="wishlist-detail-button"
                onClick={() => toggleWishlist(selectedProduct)}
            >
                {wishlist.some(
                    (item) => String(item.id) === String(selectedProduct.id)
                )
                    ? '♥ Remove from Wishlist'
                    : '♡ Add to Wishlist'}
            </button>

              <h2 className="details-price">
                ${selectedProduct.price.toFixed(2)}
              </h2>

              <p className="details-description">
                {selectedProduct.description}
              </p>

              <p className="details-stock">
                {selectedProduct.stock === 0
                  ? 'Out of stock'
                  : `In Stock: ${selectedProduct.stock} remaining`}
              </p>

              <div className="quantity-selector">
                <span>Quantity:</span>

                <button
                  onClick={() =>
                    setQuantity((current) => Math.max(1, current - 1))
                  }
                  disabled={quantity <= 1}
                >
                  -
                </button>

                <span>{quantity}</span>

                <button
                  onClick={() =>
                    setQuantity((current) =>
                      Math.min(selectedProduct.stock, current + 1)
                    )
                  }
                  disabled={quantity >= selectedProduct.stock}
                >
                  +
                </button>
              </div>

              <button
                className="details-add-button"
                onClick={() => addToCart(selectedProduct, quantity)}
                disabled={selectedProduct.stock === 0}
              >
                Add to Cart
              </button>

              {cartMessage && (
                <p className="cart-confirmation">
                  {cartMessage}
                </p>
              )}

            </div>
          </div>
        </section>

      ) : (

        /* HOMEPAGE / PRODUCT CATALOG */
        <>

          {/* Hero Banner */}
          <section className="hero" id="home">
            <div className="hero-content">
              <p className="eyebrow">WELCOME TO YORKSTORE</p>

              <h1>Anything you need, all in one place!</h1>

              <p>
                Discover everyday essentials, new favourites, and great finds
                for any part of your life.
              </p>

              <a href="#products" className="shop-button">
                Explore the Store →
              </a>
            </div>
          </section>

          {/* Categories */}
          <section className="categories section" id="categories">
            <div className="section-heading">
              <div>
                <p className="eyebrow">EXPLORE</p>
                <h2>Shop by Category</h2>
              </div>
            </div>

            <div className="category-list">
              {categories.map((category) => (
                <button
                  key={category}
                  className={
                    activeCategory === category
                      ? 'category active'
                      : 'category'
                  }
                  onClick={() => setActiveCategory(category)}
                >
                  {category}
                </button>
              ))}
            </div>
          </section>

          {/* Featured Products */}
          <section className="products section" id="products">
            <div className="section-heading">
              <div>
                <p className="eyebrow">
                    {activeCategory === 'Featured'
                        ? 'HANDPICKED FOR YOU'
                        : 'EXPLORE OUR STORE'}
                </p>
                <h2>
                    {activeCategory === 'Featured'
                        ? 'Featured Products'
                        : activeCategory === 'All Products'
                            ? 'All Products'
                            : activeCategory}
                </h2>
              </div>

              <span className="product-count">
                {filteredProducts.length} products
              </span>
            </div>
            <div className="sorting-controls">
                <div className="filter-control">
                    <label htmlFor="brand-filter">Brand:</label>
                    <select
                        id="brand-filter"
                        value={activeBrand}
                        onChange={(e) => setActiveBrand(e.target.value)}
                    >
                        {brands.map((brand) => (
                            <option key={brand} value={brand}>
                                {brand}
                            </option>
                        ))}
                    </select>
                </div>

                <div className="filter-control">
                    <label htmlFor="product-sort">Sort by:</label>
                    <select
                        id="product-sort"
                        value={sortOption}
                        onChange={(e) => setSortOption(e.target.value)}
                    >
                        <option value="default">Default</option>
                        <option value="price-low">Price: Low to High</option>
                        <option value="price-high">Price: High to Low</option>
                        <option value="name-az">Name: A to Z</option>
                        <option value="name-za">Name: Z to A</option>
                    </select>
                </div>

                <button
                    type="button"
                    onClick={() => {
                        setActiveCategory('All Products');
                        setActiveBrand('All Brands');
                        setSearch('');
                        setSortOption('default');
                    }}
                >
                    Clear Filters
                </button>
            </div>
            <div className="product-grid">
              {sortedProducts.map((product) => (
                <article className="product-card" key={product.id}>

                  <div
                    className="product-image clickable-product"
                    onClick={() => openProduct(product)}
                  >
                    <img src={product.image} alt={product.name} />
                    {['Classic Hoodie', 'Little Prince'].includes(product.name) && (
                        <span className="featured-label">Featured</span>
                    )}
                  </div>

                  <div className="product-info">
                    <p className="product-category">
                      {product.category}
                    </p>

                    <div className="product-title-row">
                        <h3
                            className="clickable-title"
                            onClick={() => openProduct(product)}
                        >
                            {product.name}
                        </h3>

                        <button
                            className="wishlist-button"
                            type="button"
                            onClick={() => toggleWishlist(product)}
                            aria-label={
                                wishlist.some((item) => String(item.id) === String(product.id))
                                    ? 'Remove from wishlist'
                                    : 'Add to wishlist'
                            }
                        >
                            {wishlist.some((item) => String(item.id) === String(product.id))
                            ? '♥'
                            : '♡'}
                        </button>
                    </div>

                    <div className="product-bottom">
                      <strong>${product.price.toFixed(2)}</strong>

                      <button
                        className="add-button"
                        onClick={() => addToCart(product, 1)}
                        disabled={product.stock === 0}
                      >
                        {product.stock === 0
                          ? 'Out of Stock'
                          : 'Add to Cart +'}
                      </button>
                    </div>

                    <button
                      className="view-details-button"
                      onClick={() => openProduct(product)}
                    >
                      View Details
                    </button>
                  </div>

                </article>
              ))}
            </div>

            {filteredProducts.length === 0 && (
              <p className="empty-message">
                No products found. Try another search.
              </p>
            )}

          </section>

        </>
      )}

      {/* Footer */}
      <footer className="footer">
        <div className="logo" onClick={goToShop}>
          York<span>Store</span>
        </div>

        <p>Your everyday store all in one place.</p>
        <p>2026 YorkStore</p>
      </footer>

    </div>
  );
}

export default App;
