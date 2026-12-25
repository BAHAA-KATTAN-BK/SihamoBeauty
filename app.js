// 1. Supabase client (keep your existing SUPABASE_URL and SUPABASE_ANON_KEY)
const db = window.supabase.createClient("=https://hvczijqchhsmhwwnzsee.supabase.co", "sb_publishable_HCY95h2CzfaX4_3rC6KQgA_Ol2wLUMI");

// 2. App state
let allProducts = [];
let cart = JSON.parse(localStorage.getItem("myshop_cart") || "[]");
let selectedShade = null;

// 3. DOM elements (present depending on current page)
const productGrid = document.getElementById("product-grid");
const productDetailEl = document.getElementById("product-detail");
const searchInput = document.getElementById("search-input");
const categoryFilter = document.getElementById("category-filter");
const cartCount = document.getElementById("cart-count");
const cartItemsEl = document.getElementById("cart-items");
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
    return product.shades;
  }
  if (typeof product.shades === "string" && product.shades.trim()) {
    return product.shades.split(",").map((s) => s.trim()).filter(Boolean);
  }
  return DEFAULT_SHADES;
}

// 5. Load products from Supabase
async function loadProducts() {
  const { data, error } = await db
    .from("products")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) {
    if (productGrid) {
      productGrid.innerHTML = `<p class="status-msg">Could not load products. Check your Supabase URL & anon key.</p>`;
    }
    if (productDetailEl) {
      productDetailEl.innerHTML = `<p class="status-msg">Could not load product details.</p>`;
    }
    console.error(error);
    return;
  }

  allProducts = data || [];

  if (productGrid) {
    populateCategories(allProducts);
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

function populateCategories(products) {
  if (!categoryFilter) return;
  const categories = ["All", ...new Set(products.map((p) => p.category).filter(Boolean))];
  categoryFilter.innerHTML = categories
    .map((c) => `<option value="${c}">${c}</option>`)
    .join("");
}

function renderProducts() {
  if (!productGrid) return;
  const query = (searchInput?.value || "").trim().toLowerCase();
  const cat = categoryFilter?.value || "All";

  const filtered = allProducts.filter((p) => {
    const matchesCat = cat === "All" || (p.category || "").toLowerCase() === cat.toLowerCase();
    const matchesSearch =
      (p.name || "").toLowerCase().includes(query) ||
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
  selectedShade = shades[0] || null;

  productDetailEl.innerHTML = `
    <div>
      <img src="${product.image_url || "https://via.placeholder.com/600x600?text=SihamoBeauty"}" alt="${product.name}" />
    </div>
    <div>
      <span class="product-category">${product.category || "Makeup"}</span>
      <h1 style="font-size:2.2rem;margin:0.35rem 0 0.5rem;">${product.name}</h1>
      <p class="price" style="font-size:1.35rem;margin-bottom:1rem;">${formatPrice(product.price)}</p>
      <p style="color:var(--muted);">${product.description || "Soft-glam formula crafted for everyday radiance."}</p>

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

      <button type="button" class="btn" id="detail-add-btn">Add to Bag</button>
      <p style="margin-top:1rem;font-size:0.85rem;color:var(--muted);">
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
function addToCart(productId, shade = null) {
  const product = allProducts.find((p) => String(p.id) === String(productId));
  if (!product) return;

  const chosenShade = shade || getShades(product)[0] || "Standard";
  const cartKey = `${product.id}::${chosenShade}`;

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
  const totalPrice = cart.reduce((sum, i) => sum + i.price * i.qty, 0);

  if (cartCount) cartCount.textContent = totalQty;
  if (cartTotalEl) cartTotalEl.textContent = formatPrice(totalPrice);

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
  if (cart.length === 0 || !placeOrderBtn || !orderFeedback) return;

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
