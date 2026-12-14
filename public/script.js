const API_URL = "https://http-api-1.zavhorodnii.org";
const LIMIT = 10;

const productsList = document.getElementById("products");
const statusText = document.getElementById("status");
const prevBtn = document.querySelector("#pagination button:first-child");
const nextBtn = document.querySelector("#pagination button:last-child");
const pageInfo = document.querySelector(".page-info");

let currentPage = 1;

// запит на сервер за товарами
async function getProducts(page) {
  const res = await fetch(`${API_URL}/api/products?page=${page}&limit=${LIMIT}`);
  if (!res.ok) {
    throw new Error("Failed to load products");
  }
  return res.json();
}

// форматування ціни
function formatPrice(price) {
  return "$" + Number(price).toLocaleString("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2
  });
}

// створення однієї картки товару
function createProductCard(product) {
  const li = document.createElement("li");
  li.className = "product";

  const isFeatured = product.is_featured === 1;
  const hasSale = product.sale_price !== null && product.sale_price < product.price;
  const isOutOfStock = product.stock_quantity === 0;
  const isLowStock = product.stock_quantity > 0 && product.stock_quantity <= product.min_stock_level;

  if (isFeatured) li.classList.add("featured");
  if (isLowStock) li.classList.add("low-stock");

  // бейджі Featured та знижки
  let badges = "";
  if (isFeatured) {
    badges += `<span class="label label-featured">Featured</span>`;
  }
  if (hasSale) {
    const discount = Math.round((1 - product.sale_price / product.price) * 100);
    badges += `<span class="label label-sale">-${discount}%</span>`;
  }

  // ціна зі знижкою або звичайна, якщо зі знижкою то показується і стара і нова ціни
  let priceHtml = formatPrice(product.price);
  if (hasSale) {
    priceHtml = `
      <span class="sale">${formatPrice(product.sale_price)}</span>
      <span class="old-price">${formatPrice(product.price)}</span>
    `;
  }

  // статус наявності
  let stockText = `In stock · ${product.stock_quantity} pcs`;
  let stockClass = "stock in-stock";

  if (isOutOfStock) {
    stockText = "Out of stock";
    stockClass = "stock low";
  } else if (isLowStock) {
    stockText = `Low stock · ${product.stock_quantity} pcs`;
    stockClass = "stock low";
  }

  const weight = product.weight ? `${product.weight} kg` : "—";   // через тернарний оператор


  const imageHtml = product.image_url
      ? `<img src="${product.image_url}" alt="${product.name}">` : "";

  li.innerHTML = `
    <div class="product-thumb">${imageHtml}</div>
    <div class="product-info">
      <div class="product-top">
        <h2 class="product-title">${product.name}</h2>
        ${badges}
      </div>
      <p class="product-desc">${product.description || ""}</p>
      <dl class="product-specs">
        <div><dt>SKU</dt><dd>${product.sku}</dd></div>
        <div><dt>Rating</dt><dd>${product.rating_average} / 5 (${product.rating_count})</dd></div>
        <div><dt>Weight</dt><dd>${weight}</dd></div>
      </dl>
    </div>
    <div class="product-side">
      <p class="price">${priceHtml}</p>
      <p class="${stockClass}">${stockText}</p>
      <button type="button" class="btn btn-primary">Add to wishlist</button>
    </div>
  `;

  return li;
}

// головна функція завантаження і рендеру
async function loadProducts() {
  statusText.classList.remove("error");
  statusText.textContent = "Loading...";
  prevBtn.disabled = true;
  nextBtn.disabled = true;

  try {
    const result = await getProducts(currentPage);
    const items = result.data;
    const pagination = result.pagination;

    // очищаємо статичні приклади з HTML
    productsList.innerHTML = "";

    for (let i = 0; i < items.length; i++) {
      const card = createProductCard(items[i]);
      productsList.appendChild(card);
    }

    // оновлюємо лічильник і пагінацію
    statusText.textContent = `Showing ${items.length} of ${pagination.total} products`;
    pageInfo.textContent = `${pagination.page} / ${pagination.totalPages}`;

    prevBtn.disabled = !pagination.hasPrev;
    nextBtn.disabled = !pagination.hasNext;
  } catch (err) {
    console.log(err);
    statusText.textContent = "Error: could not load products";
    statusText.classList.add("error");
  }
}

prevBtn.addEventListener("click", () => {
  if (currentPage > 1) {
    currentPage--;
    loadProducts();
  }
});

nextBtn.addEventListener("click", () => {
  currentPage++;
  loadProducts();
});

loadProducts();