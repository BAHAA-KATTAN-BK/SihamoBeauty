// 1. Supabase client
// REPLACE the placeholders below with your actual Supabase Project URL and Anon Key
// (Found in Supabase Dashboard -> Project Settings -> API)
const SUPABASE_URL = "https://hvczijqchhsmhwwnzsee.supabase.co";
const SUPABASE_ANON_KEY = "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.eyJpc3MiOiJzdXBhYmFzZSIsInJlZiI6Imh2Y3ppanFjaGhzbWh3d256c2VlIiwicm9sZSI6ImFub24iLCJpYXQiOjE3OTc1NjU0MzMsImV4cCI6MjExMzE0MTQzM30.bIz6lCiFOKUJV8taWmvu3I7OicsrkzMdmLUUWEiXygI";

const DELIVERY_FEE = 3.00;

const db =window.supabase.createClient(SUPABASE_URL, SUPABASE_ANON_KEY)

// 2. App state
let allProducts = [];
let cart = JSON.parse(localStorage.getItem("myshop_cart") || "[]");
let selectedShade = null;

// 3. DOM elements (present depending on current page)
const productGrid = document.getElementById("product-grid");
const productDetailEl = document.getElementById("product-detail");
const searchInput = document.getElementById("search-input");
const categoryFilter = document.getElementById("category-filter");
const navLinksEl = document.querySelector(".nav-links");
const cartCount = document.getElementById("cart-count");
const cartItemsEl = document.getElementById("cart-items");
const cartSubtotalEl = document.getElementById("cart-subtotal");
const cartDeliveryEl = document.getElementById("cart-delivery");
const cartTotalEl = document.getElementById("cart-total");
const cartDrawer = document.getElementById("cart-drawer");
const cartOverlay = document.getElementById("cart-overlay");
const checkoutForm = document.getElementById("checkout-form");
const contactForm = document.getElementById("contact-form");
const orderFeedback = document.getElementById("order-feedback");
const placeOrderBtn = document.getElementById("place-order-btn");

// 4. Helpers
const formatPrice = (n) => `$${Number(n).toFixed(2)}`;
const saveCart = () => localStorage.setItem("myshop_cart", JSON.stringify(cart));
const getQueryParam = (key) => new URLSearchParams(window.location.search).get(key);

const DEFAULT_SHADES = ["Velvet Rose", "Warm Beige", "Soft Berry", "Nude Mauve"];

function getShades(product) {
  if (Array.isArray(product.shades) && product.shades.length > 0) {
    return product.shades.map((s) => String(s).trim()).filter(Boolean);
  }
  if (typeof product.shades === "string" && product.shades.trim()) {
    return product.shades.split(",").map((s) => s.trim()).filter(Boolean);
  }
  return [];
}

// 5. Load products from Supabase
async function loadProducts() {
  if (!db) {
    const msg =
      "Please set your SUPABASE_URL and SUPABASE_ANON_KEY at the top of app.js.";
    if (productGrid) {
      productGrid.innerHTML = `<p class="status-msg">${msg}</p>`;
    }
    if (productDetailEl) {
      productDetailEl.innerHTML = `<p class="status-msg">${msg}</p>`;
    }
    console.error(msg);
    return;
  }

  const { data, error } = await db
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    if (productGrid) {
      productGrid.innerHTML = `<p class="status-msg">Could not load products: ${error.message}</p>`;
    }
    if (productDetailEl) {
      productDetailEl.innerHTML = `<p class="status-msg">Could not load product details: ${error.message}</p>`;
    }
    console.error(error);
    return;
  }

  allProducts = data || [];

  // Populate header ONLY with categories that actually exist in Supabase
  const categories = [...new Set(allProducts.map((p) => (p.category || "").trim()).filter(Boolean))];
  populateNavCategories(categories);

  if (productGrid) {
    populateCategories(categories);
    const urlCategory = getQueryParam("category");
    if (urlCategory && categoryFilter) {
      const match = [...categoryFilter.options].find(
        (opt) => opt.value.toLowerCase() === urlCategory.toLowerCase()
      );
      if (match) categoryFilter.value = match.value;
    }
    renderProducts();
  }

  if (productDetailEl) {
    renderProductDetail();
  }
}

function populateNavCategories(categories) {
  if (!navLinksEl) return;
  const currentPage = window.location.pathname.split("/").pop() || "index.html";
  const currentCat = (getQueryParam("category") || "").toLowerCase();

  const isIndex = currentPage === "index.html" || currentPage === "";
  const categoryLinks = categories
    .map((c) => {
      const isActive = isIndex && currentCat === c.toLowerCase();
      return `<a href="index.html?category=${encodeURIComponent(c)}" class="${isActive ? "active" : ""}">${c}</a>`;
    })
    .join("");

  navLinksEl.innerHTML = `
    <a href="index.html" class="${isIndex && !currentCat ? "active" : ""}">Shop All</a>
    ${categoryLinks}
    <a href="about.html" class="${currentPage === "about.html" ? "active" : ""}">About & Contact</a>
  `;
}

function populateCategories(categories) {
  if (!categoryFilter) return;
  const list = ["All", ...categories];
  categoryFilter.innerHTML = list
    .map((c) => `<option value="${c}">${c === "All" ? "All Categories" : c}</option>`)
    .join("");
}

function renderProductDetail() {
  if (!productDetailEl) return;
  const id = getQueryParam("id");
  const product = allProducts.find((p) => String(p.id) === String(id));

  if (!product) {
    productDetailEl.innerHTML = `
      <div class="status-msg">
        <p>Product not found.</p>
        <a href="index.html" class="btn" style="margin-top:1rem;">Back to Shop</a>
      </div>
    `;
    return;
  }

  if (filtered.length === 0) {
    productGrid.innerHTML = `<p class="status-msg">No products match your search.</p>`;
    return;
  }

  productGrid.innerHTML = filtered
    .map(
      (p) => `
      <article class="product-card">
        <a class="product-link" href="product.html?id=${encodeURIComponent(p.id)}">
          <img src="${p.image_url || "https://via.placeholder.com/400x300?text=No+Image"}" alt="${p.name}" loading="lazy" />
          <div class="product-body">
            <span class="product-category">${p.category || "Makeup"}</span>
            <h3>${p.name}</h3>
            <p class="product-desc">${p.description || ""}</p>
          </div>
        </a>
        <div class="product-body" style="padding-top:0;flex:0;">
          <div class="product-footer">
            <span class="price">${formatPrice(p.price)}</span>
            <button class="add-btn" data-id="${p.id}">Add to Bag</button>
          </div>
        </div>
      </article>
    `
    )
    .join("");
}

function renderProductDetail() {
  if (!productDetailEl) return;
  const id = getQueryParam("id");
  const product = allProducts.find((p) => String(p.id) === String(id));

  if (!product) {
    productDetailEl.innerHTML = `
      <div class="status-msg">
        <p>Product not found.</p>
        <a href="index.html" class="btn" style="margin-top:1rem;">Back to Shop</a>
      </div>
    `;
    return;
  }

  document.title = `${product.name} — SihamoBeauty`;
  const shades = getShades(product);
  selectedShade = shades.length > 0 ? shades[0] : "";

  const shadesHtml =
    shades.length > 0
      ? `
      <div style="margin-top:1.4rem;">
        <strong style="font-size:0.9rem;">Shade: <span id="selected-shade-label">${selectedShade}</span></strong>
        <div class="shades" id="shade-options">
          ${shades
            .map(
              (shade, idx) => `
              <button type="button" class="shade-btn ${idx === 0 ? "active" : ""}" data-shade="${shade}">
                ${shade}
              </button>
            `
            )
            .join("")}
        </div>
      </div>
    `
      : "";

  productDetailEl.innerHTML = `
    <div>
      <img src="${product.image_url || "https://via.placeholder.com/600x600?text=SihamoBeauty"}" alt="${product.name}" />
    </div>
    <div>
      <span class="product-category">${product.category || "Makeup"}</span>
      <h1 style="font-size:2.2rem;margin:0.35rem 0 0.5rem;">${product.name}</h1>
      <p class="price" style="font-size:1.35rem;margin-bottom:1rem;">${formatPrice(product.price)}</p>
      <p style="color:var(--muted);">${product.description || ""}</p>

      ${shadesHtml}

      <button type="button" class="btn" id="detail-add-btn" style="margin-top:1rem;">Add to Bag</button>
      <p style="margin-top:0.85rem;font-size:0.85rem;color:var(--muted);">
        Delivery fee: <strong>$3.00</strong> flat rate on all orders.
      </p>
      <p style="margin-top:0.35rem;font-size:0.85rem;color:var(--muted);">
        ${product.stock > 0 ? `In stock (${product.stock} available)` : "Limited availability"}
      </p>
    </div>
  `;

  document.getElementById("shade-options")?.addEventListener("click", (e) => {
    const btn = e.target.closest(".shade-btn");
    if (!btn) return;
    selectedShade = btn.dataset.shade;
    document.getElementById("selected-shade-label").textContent = selectedShade;
    document.querySelectorAll(".shade-btn").forEach((b) => b.classList.remove("active"));
    btn.classList.add("active");
  });

  document.getElementById("detail-add-btn")?.addEventListener("click", () => {
    addToCart(product.id, selectedShade);
  });
}

// 6. Cart logic
function addToCart(productId, shade = "") {
  const product = allProducts.find((p) => String(p.id) === String(productId));
  if (!product) return;

  const shades = getShades(product);
  const chosenShade = shade || (shades.length > 0 ? shades[0] : "");
  const cartKey = chosenShade ? `${product.id}::${chosenShade}` : String(product.id);

  const existing = cart.find((item) => item.key === cartKey);
  if (existing) {
    existing.qty += 1;
  } else {
    cart.push({
      key: cartKey,
      id: product.id,
      name: product.name,
      shade: chosenShade,
      price: Number(product.price),
      qty: 1,
    });
  }

  saveCart();
  renderCart();
  openCart();
}
function updateQty(itemKey, delta) {
  const item = cart.find((i) => i.key === itemKey || String(i.id) === String(itemKey));
  if (!item) return;

  item.qty += delta;
  if (item.qty <= 0) {
    cart = cart.filter((i) => i !== item);
  }

  saveCart();
  renderCart();
}

function renderCart() {
  const totalQty = cart.reduce((sum, i) => sum + i.qty, 0);
  const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const delivery = cart.length > 0 ? DELIVERY_FEE : 0;
  const grandTotal = subtotal + delivery;

  if (cartCount) cartCount.textContent = totalQty;
  if (cartSubtotalEl) cartSubtotalEl.textContent = formatPrice(subtotal);
  if (cartDeliveryEl) cartDeliveryEl.textContent = formatPrice(DELIVERY_FEE);
  if (cartTotalEl) cartTotalEl.textContent = formatPrice(grandTotal);

  if (!cartItemsEl) return;

  if (cart.length === 0) {
    cartItemsEl.innerHTML = `<p class="status-msg">Your bag is empty.</p>`;
    if (placeOrderBtn) placeOrderBtn.disabled = true;
    return;
  }

  if (placeOrderBtn) placeOrderBtn.disabled = false;
  cartItemsEl.innerHTML = cart
    .map((i) => {
      const key = i.key || i.id;
      return `
        <div class="cart-item">
          <div>
            <strong>${i.name}</strong>
            ${i.shade ? `<div style="font-size:0.8rem;color:var(--accent-dark);">Shade: ${i.shade}</div>` : ""}
            <div style="font-size:0.85rem;color:var(--muted)">${formatPrice(i.price)} each</div>
          </div>
          <div class="qty-controls">
            <button type="button" data-action="dec" data-key="${key}">-</button>
            <span>${i.qty}</span>
            <button type="button" data-action="inc" data-key="${key}">+</button>
          </div>
        </div>
      `;
    })
    .join("");
}

function openCart() {
  cartDrawer?.classList.remove("hidden");
  cartOverlay?.classList.remove("hidden");
}

function closeCart() {
  cartDrawer?.classList.add("hidden");
  cartOverlay?.classList.add("hidden");
}

// 7. Submit order to Supabase
checkoutForm?.addEventListener("submit", async (e) => {
  e.preventDefault();
  if (!db || cart.length === 0 || !placeOrderBtn || !orderFeedback) return;

  placeOrderBtn.disabled = true;
  placeOrderBtn.textContent = "Submitting...";
  orderFeedback.classList.add("hidden");

  const subtotal = cart.reduce((sum, i) => sum + i.price * i.qty, 0);
  const total = subtotal + DELIVERY_FEE;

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
  orderFeedback.textContent = "Order received! Delivery ($3.00) is included in your total.";
  orderFeedback.classList.remove("hidden");
});

// Optional contact form feedback
contactForm?.addEventListener("submit", (e) => {
  e.preventDefault();
  alert("Thank you for messaging SihamoBeauty! We will reply shortly.");
  contactForm.reset();
});

// 8. Event listeners
document.getElementById("cart-toggle")?.addEventListener("click", openCart);
document.getElementById("cart-close")?.addEventListener("click", closeCart);
cartOverlay?.addEventListener("click", closeCart);
searchInput?.addEventListener("input", renderProducts);
categoryFilter?.addEventListener("change", renderProducts);

productGrid?.addEventListener("click", (e) => {
  const btn = e.target.closest(".add-btn");
  if (btn) {
    addToCart(btn.dataset.id);
  }
});

cartItemsEl?.addEventListener("click", (e) => {
  const btn = e.target.closest("button[data-action]");
  if (!btn) return;
  const key = btn.dataset.key;
  if (btn.dataset.action === "inc") updateQty(key, 1);
  if (btn.dataset.action === "dec") updateQty(key, -1);
});

// Init
renderCart();
loadProducts();
