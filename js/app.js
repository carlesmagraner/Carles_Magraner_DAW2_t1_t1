// Estado global
let allProducts = [];     // productos originales de la API (NO se modifican)
let filteredProducts = []; // lo que se muestra en resultados
let cart = [];            // carrito

// Referencias DOM
const resultsGrid = document.getElementById("resultsGrid");
const emptyResults = document.getElementById("emptyResults");

const minPriceInput = document.getElementById("minPrice");
const categorySelect = document.getElementById("categorySelect");
const brandSelect = document.getElementById("brandSelect");
const applyFilterBtn = document.getElementById("applyFilterBtn");

const cartList = document.getElementById("cartList");
const cartTotal = document.getElementById("cartTotal");
const buyBtn = document.getElementById("buyBtn");

// 1) Cargar datos al iniciar
document.addEventListener("DOMContentLoaded", init);

async function init() {
  await loadProducts();
  buildSelectOptions();
  applyFiltersAndRender(); // primera carga sin filtros
}

// Fetch a la API
async function loadProducts() {
  try {
    const res = await fetch("https://dummyjson.com/products");
    if (!res.ok) throw new Error("Error HTTP: " + res.status);

    const data = await res.json();
    allProducts = data.products ?? [];
  } catch (err) {
    console.error(err);
    resultsGrid.innerHTML = "";
    emptyResults.hidden = false;
    emptyResults.textContent = "No se pudieron cargar los productos. Revisa conexión / API.";
  }
}

// 2) Rellenar selects (categoría y marca) desde los productos
function buildSelectOptions() {
  const categories = uniqueSorted(allProducts.map(p => p.category).filter(Boolean));
  const brands = uniqueSorted(allProducts.map(p => p.brand).filter(Boolean));

  fillSelect(categorySelect, categories);
  fillSelect(brandSelect, brands);
}

function uniqueSorted(arr) {
  return Array.from(new Set(arr)).sort((a, b) => a.localeCompare(b));
}

function fillSelect(selectEl, values) {
  // deja la primera opción ("Todas")
  selectEl.querySelectorAll("option:not(:first-child)").forEach(o => o.remove());
  for (const v of values) {
    const opt = document.createElement("option");
    opt.value = v;
    opt.textContent = v;
    selectEl.appendChild(opt);
  }
}

// 3) Filtros
applyFilterBtn.addEventListener("click", applyFiltersAndRender);

function applyFiltersAndRender() {
  const minPrice = Number(minPriceInput.value) || 0;
  const category = categorySelect.value;
  const brand = brandSelect.value;

  filteredProducts = allProducts.filter(p => {
    const okPrice = (Number(p.price) || 0) >= minPrice;
    const okCategory = !category || p.category === category;
    const okBrand = !brand || p.brand === brand;
    return okPrice && okCategory && okBrand;
  });

  renderProducts(filteredProducts);
}

// 4) Render de cards
function renderProducts(list) {
  resultsGrid.innerHTML = "";
  emptyResults.hidden = list.length !== 0;

  for (const p of list) {
    const card = document.createElement("article");
    card.className = "card animate__animated animate__fadeIn";

    const img = document.createElement("img");
    img.src = p.thumbnail;
    img.alt = p.title;

    const content = document.createElement("div");
    content.className = "content";

    const title = document.createElement("div");
    title.className = "title";
    title.textContent = p.title;

    const badges = document.createElement("div");
    badges.className = "badges";

    const cat = document.createElement("span");
    cat.className = "badge";
    cat.textContent = p.category;

    const br = document.createElement("span");
    br.className = "badge";
    br.textContent = p.brand;

    badges.append(cat, br);

    const price = document.createElement("div");
    price.className = "price";
    price.textContent = `${p.price} €`;

    const btn = document.createElement("button");
    btn.className = "addBtn";
    btn.textContent = "Añadir al carrito";
    btn.addEventListener("click", () => addToCart(p));

    content.append(title, badges, price, btn);
    card.append(img, content);
    resultsGrid.appendChild(card);
  }
}

// 5) Carrito
function addToCart(product) {
  cart.push(product);
  renderCart();

  // animación rápida en el carrito
  cartList.classList.remove("animate__animated", "animate__pulse");
  void cartList.offsetWidth; // reflow para reiniciar animación
  cartList.classList.add("animate__animated", "animate__pulse");
}

function renderCart() {
  cartList.innerHTML = "";

  for (const item of cart) {
    const li = document.createElement("li");
    li.className = "cartItem";
    li.innerHTML = `
      <span>${escapeHtml(item.title)}</span>
      <strong>${item.price} €</strong>
    `;
    cartList.appendChild(li);
  }

  const total = cart.reduce((sum, p) => sum + (Number(p.price) || 0), 0);
  cartTotal.textContent = total.toFixed(2);
}

function escapeHtml(str) {
  return String(str)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;")
    .replaceAll("'", "&#039;");
}

// 6) Comprar (SweetAlert2)
buyBtn.addEventListener("click", async () => {
  const total = Number(cartTotal.textContent) || 0;

  if (cart.length === 0) {
    await Swal.fire({
      icon: "info",
      title: "Carrito vacío",
      text: "Añade productos antes de comprar."
    });
    return;
  }

  const result = await Swal.fire({
    icon: "warning",
    title: "Confirmar compra",
    text: `Vas a realizar una compra por valor de ${total.toFixed(2)} €. ¿Estás seguro?`,
    showCancelButton: true,
    confirmButtonText: "Sí, comprar",
    cancelButtonText: "Cancelar"
  });

  if (result.isConfirmed) {
    cart = [];
    renderCart();

    await Swal.fire({
      icon: "success",
      title: "Compra realizada",
      text: "Carrito vaciado correctamente."
    });
  }
});
