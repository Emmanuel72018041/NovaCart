const API_URL = "https://dummyjson.com/products?limit=12";
const STORAGE_KEYS = { products: "novacart_products_v1", cart: "novacart_cart_v1" };

let products = [];
let cart = JSON.parse(localStorage.getItem(STORAGE_KEYS.cart) || "[]");

const $ = (id) => document.getElementById(id);
const money = (value) => new Intl.NumberFormat("en-IN", { style: "currency", currency: "INR", maximumFractionDigits: 2 }).format(Number(value) || 0);
const safeText = (value = "") => String(value).replace(/[&<>"']/g, c => ({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]));
const fallbackImage = "https://placehold.co/500x400/eef0e7/89936e?text=NovaCart";

function saveProducts() { localStorage.setItem(STORAGE_KEYS.products, JSON.stringify(products)); }
function saveCart() { localStorage.setItem(STORAGE_KEYS.cart, JSON.stringify(cart)); }
function toast(message) {
  $("toast").textContent = message; $("toast").classList.add("show");
  clearTimeout(toast.timer); toast.timer = setTimeout(() => $("toast").classList.remove("show"), 2300);
}

async function loadProducts() {
  const saved = localStorage.getItem(STORAGE_KEYS.products);
  if (saved) {
    try { products = JSON.parse(saved); renderAll(); return; } catch { localStorage.removeItem(STORAGE_KEYS.products); }
  }
  try {
    const response = await fetch(API_URL);
    if (!response.ok) throw new Error("API request failed");
    const data = await response.json();
    products = data.products.map(item => ({
      id: String(item.id), title: item.title, price: Number(item.price) * 83,
      category: item.category, description: item.description,
      image: item.thumbnail || item.images?.[0] || fallbackImage
    }));
    saveProducts();
  } catch (error) {
    products = [
      {id:"p101",title:"Everyday Wireless Headphones",price:2499,category:"Electronics",description:"Comfortable sound for work, study and travel.",image:fallbackImage},
      {id:"p102",title:"Minimal Desk Lamp",price:1299,category:"Home",description:"A warm, simple light for your favourite corner.",image:fallbackImage},
      {id:"p103",title:"Canvas Weekend Bag",price:1899,category:"Accessories",description:"A versatile carry-all for everyday adventures.",image:fallbackImage},
      {id:"p104",title:"Ceramic Coffee Set",price:899,category:"Home",description:"A simple set to make your coffee break special.",image:fallbackImage}
    ];
    saveProducts();
    toast("Showing sample products. External API could not be reached.");
  }
  renderAll();
}

function renderProducts() {
  const term = $("searchInput").value.trim().toLowerCase();
  const category = $("categoryFilter").value;
  let visible = products.filter(p =>
    (p.title + " " + p.description + " " + p.category).toLowerCase().includes(term) &&
    (category === "all" || p.category === category)
  );
  const sort = $("sortSelect").value;
  if (sort === "low") visible.sort((a,b) => a.price-b.price);
  if (sort === "high") visible.sort((a,b) => b.price-a.price);
  if (sort === "name") visible.sort((a,b) => a.title.localeCompare(b.title));

  $("resultCount").textContent = `${visible.length} product${visible.length === 1 ? "" : "s"} found`;
  $("emptyState").classList.toggle("hidden", visible.length !== 0);
  $("productGrid").innerHTML = visible.map(p => `
    <article class="product-card">
      <span class="tag">CURATED FIND</span>
      <div class="product-image"><img src="${safeText(p.image || fallbackImage)}" alt="${safeText(p.title)}" onerror="this.src='${fallbackImage}'"></div>
      <div class="product-info">
        <span class="product-category">${safeText(p.category)}</span>
        <h3 title="${safeText(p.title)}">${safeText(p.title)}</h3>
        <p class="product-desc">${safeText(p.description || "A thoughtful everyday essential.")}</p>
        <div class="product-bottom"><strong class="price">${money(p.price)}</strong><button class="add-btn" data-add="${safeText(p.id)}">+ Add to bag</button></div>
      </div>
    </article>`).join("");
}

function renderCategories() {
  const current = $("categoryFilter").value;
  const categories = [...new Set(products.map(p => p.category).filter(Boolean))].sort();
  $("categoryFilter").innerHTML = '<option value="all">All categories</option>' + categories.map(c => `<option value="${safeText(c)}">${safeText(c)}</option>`).join("");
  $("categoryFilter").value = categories.includes(current) ? current : "all";
}

function renderCart() {
  const count = cart.reduce((sum, item) => sum + item.quantity, 0);
  const total = cart.reduce((sum, item) => {
    const product = products.find(p => p.id === item.id);
    return sum + (product ? product.price * item.quantity : 0);
  }, 0);
  $("cartCount").textContent = count; $("drawerCount").textContent = `(${count})`; $("cartTotal").textContent = money(total);
  if (!cart.length) {
    $("cartItems").innerHTML = '<p class="muted">Your bag is waiting for something good.</p>';
    return;
  }
  $("cartItems").innerHTML = cart.map(item => {
    const p = products.find(product => product.id === item.id);
    if (!p) return "";
    return `<div class="cart-row">
      <img src="${safeText(p.image || fallbackImage)}" alt="">
      <div><b>${safeText(p.title)}</b><small>${money(p.price)} each</small>
        <div class="qty-controls"><button data-qty="-1" data-id="${safeText(p.id)}">−</button><span>${item.quantity}</span><button data-qty="1" data-id="${safeText(p.id)}">+</button></div>
      </div><button class="remove-btn" data-remove="${safeText(p.id)}" aria-label="Remove item">×</button>
    </div>`;
  }).join("");
}

function renderAdmin() {
  $("adminProductCount").textContent = `${products.length} items`;
  $("adminProductList").innerHTML = products.map(p => `<div class="admin-row">
    <div><strong>${safeText(p.title)}</strong><small>${safeText(p.category)} · ${money(p.price)}</small></div>
    <div class="admin-actions"><button data-edit="${safeText(p.id)}">Edit</button><button data-delete="${safeText(p.id)}">Delete</button></div>
  </div>`).join("") || '<p class="muted">No products yet. Add your first product above.</p>';
}

function renderAll() { renderCategories(); renderProducts(); renderCart(); renderAdmin(); }

function addToCart(id) {
  const existing = cart.find(item => item.id === id);
  if (existing) existing.quantity += 1; else cart.push({id, quantity:1});
  saveCart(); renderCart(); toast("Added to your bag.");
}

function resetProductForm() {
  $("productForm").reset(); $("productId").value = "";
  $("saveProductBtn").textContent = "Add product";
  $("cancelEdit").classList.add("hidden");
}

function openAdmin() {
  $("adminModal").classList.remove("hidden"); $("overlay").classList.remove("hidden");
}
function closePanels() {
  $("cartDrawer").classList.remove("open"); $("adminModal").classList.add("hidden"); $("overlay").classList.add("hidden");
}

$("productGrid").addEventListener("click", event => {
  const button = event.target.closest("[data-add]");
  if (button) addToCart(button.dataset.add);
});
$("searchInput").addEventListener("input", renderProducts);
$("categoryFilter").addEventListener("change", renderProducts);
$("sortSelect").addEventListener("change", renderProducts);
$("cartToggle").addEventListener("click", () => {
  $("cartDrawer").classList.add("open"); $("overlay").classList.remove("hidden");
});
$("adminToggle").addEventListener("click", openAdmin);
$("overlay").addEventListener("click", closePanels);
document.querySelectorAll("[data-close]").forEach(button => button.addEventListener("click", closePanels));

$("cartItems").addEventListener("click", event => {
  const qtyButton = event.target.closest("[data-qty]");
  const removeButton = event.target.closest("[data-remove]");
  if (qtyButton) {
    const item = cart.find(i => i.id === qtyButton.dataset.id);
    if (item) item.quantity += Number(qtyButton.dataset.qty);
    cart = cart.filter(i => i.quantity > 0);
    saveCart(); renderCart();
  }
  if (removeButton) {
    cart = cart.filter(i => i.id !== removeButton.dataset.remove);
    saveCart(); renderCart(); toast("Item removed.");
  }
});

$("productForm").addEventListener("submit", event => {
  event.preventDefault();
  const id = $("productId").value;
  const product = {
    id: id || `local-${Date.now()}`,
    title: $("productName").value.trim(),
    price: Number($("productPrice").value),
    category: $("productCategory").value.trim(),
    image: $("productImage").value.trim() || fallbackImage,
    description: $("productDescription").value.trim()
  };
  if (!product.title || !product.category || !Number.isFinite(product.price) || product.price <= 0) {
    toast("Enter a name, category and valid price."); return;
  }
  if (id) {
    products = products.map(p => p.id === id ? product : p);
    toast("Product updated.");
  } else {
    products.unshift(product);
    toast("New product created.");
  }
  saveProducts(); resetProductForm(); renderAll();
});

$("cancelEdit").addEventListener("click", resetProductForm);
$("adminProductList").addEventListener("click", event => {
  const editButton = event.target.closest("[data-edit]");
  const deleteButton = event.target.closest("[data-delete]");
  if (editButton) {
    const p = products.find(item => item.id === editButton.dataset.edit);
    if (!p) return;
    $("productId").value = p.id; $("productName").value = p.title; $("productPrice").value = p.price;
    $("productCategory").value = p.category; $("productImage").value = p.image || "";
    $("productDescription").value = p.description || "";
    $("saveProductBtn").textContent = "Save changes"; $("cancelEdit").classList.remove("hidden");
    $("productName").focus();
  }
  if (deleteButton) {
    const id = deleteButton.dataset.delete;
    const p = products.find(item => item.id === id);
    if (p && confirm(`Delete "${p.title}" from the store?`)) {
      products = products.filter(item => item.id !== id);
      cart = cart.filter(item => item.id !== id);
      saveProducts(); saveCart(); renderAll(); toast("Product deleted.");
    }
  }
});

$("checkoutBtn").addEventListener("click", () => {
  if (!cart.length) { toast("Your bag is empty."); return; }
  alert(`Demo checkout complete!\nYour order total is ${$("cartTotal").textContent}.\nNo payment was processed.`);
  cart = []; saveCart(); renderCart(); closePanels(); toast("Thank you for trying NovaCart!");
});

loadProducts();
