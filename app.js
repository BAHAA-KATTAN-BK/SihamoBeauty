// 1. Configure Supabase (replace with your project values)
const SUPABASE_URL = "https://hvczijqchhsmhwwnzsee.supabase.co";
const SUPABASE_ANON_KEY = "sb_publishable_HCY95h2CzfaX4_3rC6KQgA_Ol2wLUMI";

const db = window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY);

// 2. App state
let allProducts = [];
let cart = JSON.parse(localStorage.getItem("myshop_cart") || "[]");

// 3. DOM elements
const productGrid = document.getElementById("product-grid");
const searchInput = document.getElementById("search-input");
const categoryFilter = document.getElementById("category-filter");
const cartCount = document.getElementById("cart-count");
const cartItemsEl = document.getElementById("cart-items");
const cartTotalEl = document.getElementById("cart-total");
const cartDrawer = document.getElementById("cart-drawer");
const cartOverlay = document.getElementById("cart-overlay");
const checkoutForm = document.getElementById("checkout-form");
const orderFeedback = document.getElementById("order-feedback");
const placeOrderBtn = document.getElementById("place-order-btn");

// 4. Helpers
const formatPrice = (n) => `$${Number(n).toFixed(2)}`;
const saveCart = () => localStorage.setItem("myshop_cart", JSON.stringify(cart));

// 5. Load products from Supabase
async function loadProducts() {
  const { data, error } = await db
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    productGrid.innerHTML = `<p class="status-msg">Could not load products. Check your Supabase URL & anon key.</p>`;
    console.error(error);
    return;
  }

  allProducts = data || [];
  populateCategories(allProducts);
  renderProducts();
}

function populateCategories(products) {
  const categories = ["All", ...new Set(products.map((p) => p.category))];
  categoryFilter.innerHTML = categories
    .map((c) => `<option value="${c}">${c}</option>`)
    .join("");
}

function renderProducts() {
  const query = searchInput.value.trim().toLowerCase();
  const cat = categoryFilter.value;

  const filtered = allProducts.filter((p) => {
    const matchesCat = cat === "All" || p.category === cat;
    const matchesSearch =
      p.name.toLowerCase().includes(query) ||
      (p.description || "").toLowerCase().includes(query);
    return matchesCat && matchesSearch;
  });

  if (filtered.length === 0) {
    productGrid.innerHTML = `<p class="status-msg">No products match your search.</p>`;
    return;
  }

  productGrid.innerHTML = filtered
    .map(
      (p) => `
      <article class="product-card">
        <img src="${p.image_url || "https://via.placeholder.com/400x300?text=No+Image"}" alt="${p.name}" loading="lazy" />
        <div class="product-body">
          <span class="product-category">${p.category}</span>
          <h3>${p.name}</h3>
          <p class="product-desc">${p.description || ""}</p>
          <div class="product-footer">
            <span class="price">${formatPrice(p.price)}</span>
            <button class="add-btn" data-id="${p.id}">Add to Cart</button>
          </div>
        </div>
      </article>
    `
    )
    .join("");
}

// 6. Cart logic
function addToCart(productId) {
  const product = allProducts.find((p) => p.id === productId);
  if (!product) return;

  const existing = cart.find((item) => item.id === productId);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({ id: product.id, name: product.name, price: Number(product.price), qty: 1 });
  }

  saveCart();
  renderCart();
  openCart();
}

function updateQty(productId, delta) {
  const item = cart.find((i) => i.id === productId);
  if (!item) return;

  item.qty += delta;
  if (item.qty <= 0) {
    cart = cart.filter((i) => i.id !== productId);
  }

  saveCart();
  renderCart();
}

function renderCart() {
  const totalQty = cart.reduce((sum, i) => sum + i.qty, 0);
  const totalPrice = cart.reduce((sum, i) => sum + i.price * i.qty, 0);

  cartCount.textContent = totalQty;
  cartTotalEl.textContent = formatPrice(totalPrice);

  if (cart.length === 0) {
    cartItemsEl.innerHTML = `<p class="status-msg">Your cart is empty.</p>`;
    placeOrderBtn.disabled = true;
    return;
  }

  placeOrderBtn.disabled = false;
  cartItemsEl.innerHTML = cart
    .map(
      (i) => `
      <div class="cart-item">
        <div>
          <strong>${i.name}</strong>
          <div style="font-size:0.85rem;color:#64748b">${formatPrice(i.price)} each</div>
        </div>
        <div class="qty-controls">
          <button type="button" data-action="dec" data-id="${i.id}">-</button>
          <span>${i.qty}</span>
          <button type="button" data-action="inc" data-id="${i.id}">+</button>
        </div>
      </div>
    `
    )
    .join("");
}

function openCart() {
  cartDrawer.classList.remove("hidden");
  cartOverlay.classList.remove("hidden");
}

function closeCart() {
  cartDrawer.classList.add("hidden");
  cartOverlay.classList.add("hidden");
}

// 7. Submit order to Supabase
checkoutForm.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (cart.length === 0) return;

  placeOrderBtn.disabled = true;
  placeOrderBtn.textContent = "Submitting...";
  orderFeedback.classList.add("hidden");

  const total = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const orderPayload = {
    customer_name: document.getElementById("cust-name").value.trim(),
    phone: document.getElementById("cust-phone").value.trim(),
    address: document.getElementById("cust-address").value.trim(),
    payment_method: document.getElementById("cust-payment").value,
    items: cart,
    total,
  };

  const { error } = await db.from("orders").insert([orderPayload]);

  placeOrderBtn.textContent = "Place Order";

  if (error) {
    orderFeedback.style.color = "#dc2626";
    orderFeedback.textContent = "Order failed. Please try again.";
    orderFeedback.classList.remove("hidden");
    placeOrderBtn.disabled = false;
    console.error(error);
    return;
  }

  cart = [];
  saveCart();
  renderCart();
  checkoutForm.reset();

  orderFeedback.style.color = "#059669";
  orderFeedback.textContent = "Order received! We will contact you shortly to confirm.";
  orderFeedback.classList.remove("hidden");
});

// 8. Event listeners
document.getElementById("cart-toggle").addEventListener("click", openCart);
document.getElementById("cart-close").addEventListener("click", closeCart);
cartOverlay.addEventListener("click", closeCart);
searchInput.addEventListener("input", renderProducts);
categoryFilter.addEventListener("change", renderProducts);

productGrid.addEventListener("click", (e) => {
  if (e.target.classList.contains("add-btn")) {
    addToCart(e.target.dataset.id);
  }
});

cartItemsEl.addEventListener("click", (e) => {
  const id = e.target.dataset.id;
  if (e.target.dataset.action === "inc") updateQty(id, 1);
  if (e.target.dataset.action === "dec") updateQty(id, -1);
});

// Init
renderCart();
loadProducts();
