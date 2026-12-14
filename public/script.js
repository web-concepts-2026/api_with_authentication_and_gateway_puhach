const LIMIT = 10;
const TOKEN_KEY = "token";

const productsList = document.getElementById("products");
const statusText = document.getElementById("status");
const prevBtn = document.querySelector("#pagination button:first-child");
const nextBtn = document.querySelector("#pagination button:last-child");
const pageInfo = document.querySelector(".page-info");

// елементи логіну
const loginView = document.getElementById("login-view");
const mainView = document.getElementById("main-view");
const loginForm = document.getElementById("login-form");
const loginError = document.getElementById("login-error");
const userName = document.getElementById("user-name");
const logoutBtn = document.getElementById("logout");

let currentPage = 1;



// дістаємо login із середньої частини токена
function decodeToken(token) {
    const part = token.split(".")[1];
    const base64 = part.replace(/-/g, "+").replace(/_/g, "/");
    return JSON.parse(atob(base64));
}

function showLogin() {
    localStorage.removeItem(TOKEN_KEY);
    loginView.hidden = false;
    mainView.hidden = true;
}

function showMain(token) {
    loginView.hidden = true;
    mainView.hidden = false;
    userName.textContent = decodeToken(token).login;
    currentPage = 1;
    loadProducts();
}

// те саме що fetch, але додає токен і перевіряє 401
async function apiFetch(url) {
    const token = localStorage.getItem(TOKEN_KEY);
    const res = await fetch(url, {
        headers: { Authorization: "Bearer " + token }
    });

    if (res.status === 401) {
        showLogin();
        throw new Error("Unauthorized");
    }
    return res;
}


async function getProducts(page) {
    const res = await apiFetch(`/api/items?page=${page}&limit=${LIMIT}`);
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

    // ціна зі знижкою або звичайна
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

    const weight = product.weight ? `${product.weight} kg` : "—";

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

        productsList.innerHTML = "";

        for (let i = 0; i < items.length; i++) {
            const card = createProductCard(items[i]);
            productsList.appendChild(card);
        }

        statusText.textContent = `Showing ${items.length} of ${pagination.total} products`;
        pageInfo.textContent = `${pagination.page} / ${pagination.totalPages}`;

        prevBtn.disabled = !pagination.hasPrev;
        nextBtn.disabled = !pagination.hasNext;
    } catch (err) {
        //при 401 просто показуємо логін, помилку не пишемо
        if (err.message === "Unauthorized") {
            return;
        }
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


loginForm.addEventListener("submit", async (event) => {
    event.preventDefault();
    loginError.hidden = true;

    const res = await fetch("/auth", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
            login: document.getElementById("login").value,
            password: document.getElementById("password").value
        })
    });

    if (!res.ok) {
        loginError.textContent = "Wrong login or password";
        loginError.hidden = false;
        return;
    }

    const data = await res.json();
    localStorage.setItem(TOKEN_KEY, data.token);
    showMain(data.token);
});

logoutBtn.addEventListener("click", showLogin);


const savedToken = localStorage.getItem(TOKEN_KEY);
if (savedToken) {
    showMain(savedToken);
} else {
    showLogin();
}
