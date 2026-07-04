// App State Management
const state = {
    products: [],
    cart: [],
    user: null,
    currentView: 'store', // 'store' or 'admin'
    charts: {
        revenueTrend: null,
        categorySales: null,
        topProducts: null
    }
};

// DOM Elements
const elements = {
    // Navigation
    navStoreBtn: document.getElementById('nav-store-btn'),
    navAdminBtn: document.getElementById('nav-admin-btn'),
    storefrontView: document.getElementById('storefront-view'),
    adminView: document.getElementById('admin-view'),
    
    // Auth UI
    authSection: document.getElementById('auth-section'),
    loginTriggerBtn: document.getElementById('login-trigger-btn'),
    userProfileMenu: document.getElementById('user-profile-menu'),
    userRoleBadge: document.getElementById('user-role-badge'),
    userDisplayName: document.getElementById('user-display-name'),
    logoutBtn: document.getElementById('logout-btn'),
    
    // Catalog
    productsGrid: document.getElementById('products-grid-container'),
    catalogSearch: document.getElementById('catalog-search'),
    categoryFilters: document.getElementById('category-filters-container'),
    
    // Cart UI
    cartToggleBtn: document.getElementById('cart-toggle-btn'),
    cartBadge: document.getElementById('cart-badge'),
    cartSidebar: document.getElementById('cart-sidebar'),
    cartSidebarClose: document.getElementById('cart-sidebar-close'),
    cartItemsContainer: document.getElementById('cart-items-container'),
    cartSubtotalVal: document.getElementById('cart-subtotal-val'),
    cartSidebarFooter: document.getElementById('cart-sidebar-footer'),
    cartClearBtn: document.getElementById('cart-clear-btn'),
    cartCheckoutBtn: document.getElementById('cart-checkout-btn'),
    cartEmptyShopBtn: document.getElementById('cart-empty-shop-btn'),
    
    // Modals
    modalContainer: document.getElementById('modal-container'),
    loginModal: document.getElementById('login-modal'),
    productEditorModal: document.getElementById('product-editor-modal'),
    checkoutModal: document.getElementById('checkout-modal'),
    receiptModal: document.getElementById('receipt-modal'),
    
    // Login Form
    loginForm: document.getElementById('login-form'),
    loginUsername: document.getElementById('login-username'),
    loginPassword: document.getElementById('login-password'),
    loginError: document.getElementById('login-error'),
    
    // Product Editor Form
    productForm: document.getElementById('product-form'),
    editProductId: document.getElementById('edit-product-id'),
    productName: document.getElementById('product-name'),
    productSku: document.getElementById('product-sku'),
    productCategory: document.getElementById('product-category'),
    productPrice: document.getElementById('product-price'),
    productStock: document.getElementById('product-stock'),
    productDescription: document.getElementById('product-description'),
    productImage: document.getElementById('product-image'),
    productEditorTitle: document.getElementById('product-editor-title'),
    productEditorError: document.getElementById('product-editor-error'),
    productEditorSubmitBtn: document.getElementById('product-editor-submit-btn'),
    addProductBtn: document.getElementById('add-product-btn'),
    
    // Checkout Form
    checkoutForm: document.getElementById('checkout-form'),
    checkoutName: document.getElementById('checkout-name'),
    checkoutEmail: document.getElementById('checkout-email'),
    checkoutAddress: document.getElementById('checkout-address'),
    checkoutCity: document.getElementById('checkout-city'),
    checkoutZip: document.getElementById('checkout-zip'),
    checkoutCardNum: document.getElementById('checkout-card-num'),
    checkoutCardCvv: document.getElementById('checkout-card-cvv'),
    checkoutSubtotal: document.getElementById('checkout-subtotal'),
    checkoutTax: document.getElementById('checkout-tax'),
    checkoutShipping: document.getElementById('checkout-shipping'),
    checkoutTotal: document.getElementById('checkout-total'),
    checkoutItemsSummary: document.getElementById('checkout-items-summary'),
    checkoutError: document.getElementById('checkout-error'),
    
    // Receipt Modal Elements
    receiptDate: document.getElementById('receipt-date'),
    receiptOrderId: document.getElementById('receipt-order-id'),
    receiptCustomerName: document.getElementById('receipt-customer-name'),
    receiptItemsList: document.getElementById('receipt-items-list'),
    receiptSubtotal: document.getElementById('receipt-subtotal'),
    receiptTax: document.getElementById('receipt-tax'),
    receiptShipping: document.getElementById('receipt-shipping'),
    receiptTotal: document.getElementById('receipt-total'),
    receiptCloseBtn: document.getElementById('receipt-close-btn'),
    
    // Admin View Elements
    adminAuthWarning: document.getElementById('admin-auth-warning'),
    adminDashboardContent: document.getElementById('admin-dashboard-content'),
    adminLoginShortcutBtn: document.getElementById('admin-login-shortcut-btn'),
    inventoryTableBody: document.getElementById('inventory-table-body'),
    
    // KPI Badges
    kpiRevenue: document.getElementById('kpi-revenue'),
    kpiOrders: document.getElementById('kpi-orders'),
    kpiAov: document.getElementById('kpi-aov'),
    kpiLowStock: document.getElementById('kpi-low-stock'),
    kpiLowStockCard: document.getElementById('kpi-low-stock-card'),
    kpiLowStockDesc: document.getElementById('kpi-low-stock-desc')
};

// Global Toast System
function showToast(message, type = 'success') {
    const container = document.getElementById('toast-container');
    const toast = document.createElement('div');
    toast.className = `toast toast-${type}`;
    
    let icon = 'info';
    if (type === 'success') icon = 'check-circle-2';
    if (type === 'error') icon = 'alert-octagon';
    if (type === 'warning') icon = 'alert-triangle';
    
    toast.innerHTML = `
        <i data-lucide="${icon}"></i>
        <div class="toast-message">${message}</div>
    `;
    
    container.appendChild(toast);
    lucide.createIcons();
    
    // Slide in & Auto Remove
    setTimeout(() => {
        toast.style.opacity = '0';
        toast.style.transform = 'translateY(10px)';
        toast.style.transition = 'opacity 0.3s ease, transform 0.3s ease';
        setTimeout(() => toast.remove(), 300);
    }, 3000);
}

// REST Api Utility
async function apiRequest(url, options = {}) {
    try {
        const response = await fetch(url, {
            headers: {
                'Content-Type': 'application/json',
                ...options.headers
            },
            ...options
        });
        
        const data = await response.json();
        if (!response.ok) {
            throw new Error(data.message || 'Something went wrong.');
        }
        return data;
    } catch (error) {
        console.error(`API Error for ${url}:`, error);
        throw error;
    }
}

// -------------------------------------------------------------
// Initialization & Authentication Logic
// -------------------------------------------------------------

document.addEventListener('DOMContentLoaded', async () => {
    // Re-hydrate Cart
    const storedCart = localStorage.getItem('nexus_retail_cart');
    if (storedCart) {
        state.cart = JSON.parse(storedCart);
        updateCartBadge();
    }
    
    // Check User Session Status
    await checkUserSession();
    
    // Load Products Catalog
    await loadProducts();
    
    // Register Global UI Controls
    registerEventListeners();
    
    // Initial Icons Render
    lucide.createIcons();
});

async function checkUserSession() {
    try {
        const data = await apiRequest('/api/user');
        if (data.logged_in) {
            state.user = data.user;
            renderUserMenu();
        } else {
            state.user = null;
            renderGuestMenu();
        }
    } catch (e) {
        state.user = null;
        renderGuestMenu();
    }
}

function renderUserMenu() {
    elements.loginTriggerBtn.classList.add('hidden');
    elements.userProfileMenu.classList.remove('hidden');
    elements.userRoleBadge.textContent = state.user.role;
    elements.userDisplayName.textContent = state.user.name;
    
    // Add border color based on admin
    if (state.user.role === 'admin') {
        elements.userRoleBadge.className = 'user-badge';
        elements.adminAuthWarning.classList.add('hidden');
        elements.adminDashboardContent.classList.remove('hidden');
        if (state.currentView === 'admin') {
            loadAdminAnalytics();
        }
    } else {
        elements.userRoleBadge.className = 'user-badge badge-green';
        elements.adminAuthWarning.classList.remove('hidden');
        elements.adminDashboardContent.classList.add('hidden');
    }
}

function renderGuestMenu() {
    elements.loginTriggerBtn.classList.remove('hidden');
    elements.userProfileMenu.classList.add('hidden');
    elements.adminAuthWarning.classList.remove('hidden');
    elements.adminDashboardContent.classList.add('hidden');
}

// -------------------------------------------------------------
// Catalog Logic (Storefront Screen)
// -------------------------------------------------------------

async function loadProducts() {
    try {
        state.products = await apiRequest('/api/products');
        renderCatalog();
        
        // If logged in as admin, populate inventory table
        if (state.user && state.user.role === 'admin') {
            renderInventoryTable();
        }
    } catch (e) {
        showToast('Failed to load store products.', 'error');
    }
}

function renderCatalog() {
    const searchVal = elements.catalogSearch.value.toLowerCase().trim();
    const activeFilterBtn = elements.categoryFilters.querySelector('.filter-btn.active');
    const selectedCategory = activeFilterBtn ? activeFilterBtn.dataset.category : 'all';
    
    let filtered = state.products;
    
    // Filter by category
    if (selectedCategory !== 'all') {
        filtered = filtered.filter(p => p.category === selectedCategory);
    }
    
    // Filter by search string
    if (searchVal) {
        filtered = filtered.filter(p => 
            p.name.toLowerCase().includes(searchVal) || 
            p.sku.toLowerCase().includes(searchVal) ||
            p.description.toLowerCase().includes(searchVal)
        );
    }
    
    if (filtered.length === 0) {
        elements.productsGrid.innerHTML = `
            <div class="loading-state">
                <i data-lucide="package-search" style="width: 48px; height: 48px; margin-bottom: 1rem;"></i>
                <p>No products found matching your criteria.</p>
            </div>
        `;
        lucide.createIcons();
        return;
    }
    
    elements.productsGrid.innerHTML = filtered.map(p => {
        let stockClass = 'stock-in';
        let stockText = 'In Stock';
        if (p.stock === 0) {
            stockClass = 'stock-out';
            stockText = 'Out of Stock';
        } else if (p.stock < 10) {
            stockClass = 'stock-low';
            stockText = `Low Stock: ${p.stock} left`;
        }
        
        return `
            <div class="product-card">
                <div class="product-image-container">
                    <img src="${p.image_url}" alt="${p.name}">
                    <span class="product-category-tag">${p.category}</span>
                </div>
                <div class="product-info">
                    <h3>${p.name}</h3>
                    <p class="product-description">${p.description}</p>
                    <div class="product-meta-row">
                        <span class="product-price-tag">$${p.price.toFixed(2)}</span>
                        <span class="stock-indicator ${stockClass}">${stockText}</span>
                    </div>
                </div>
                <div class="product-card-footer">
                    <button class="btn btn-primary btn-sm add-to-cart-btn" data-id="${p.id}" ${p.stock === 0 ? 'disabled' : ''}>
                        <i data-lucide="shopping-cart"></i> ${p.stock === 0 ? 'Sold Out' : 'Add to Cart'}
                    </button>
                </div>
            </div>
        `;
    }).join('');
    
    lucide.createIcons();
    
    // Add Click listeners to "Add to Cart" buttons
    document.querySelectorAll('.add-to-cart-btn').forEach(btn => {
        btn.addEventListener('click', (e) => {
            const prodId = btn.dataset.id;
            addToCart(prodId);
        });
    });
}

// -------------------------------------------------------------
// Cart & Checkout Logic
// -------------------------------------------------------------

function addToCart(prodId) {
    const product = state.products.find(p => p.id === prodId);
    if (!product) return;
    
    const cartItem = state.cart.find(item => item.product_id === prodId);
    
    if (cartItem) {
        if (cartItem.quantity >= product.stock) {
            showToast(`Cannot add more. Maximum available stock is ${product.stock}.`, 'warning');
            return;
        }
        cartItem.quantity += 1;
    } else {
        state.cart.push({
            product_id: prodId,
            quantity: 1
        });
    }
    
    saveCart();
    updateCartBadge();
    showToast(`Added ${product.name} to cart.`, 'success');
}

function saveCart() {
    localStorage.setItem('nexus_retail_cart', JSON.stringify(state.cart));
}

function updateCartBadge() {
    const totalCount = state.cart.reduce((sum, item) => sum + item.quantity, 0);
    elements.cartBadge.textContent = totalCount;
    document.getElementById('cart-sidebar-count').textContent = totalCount;
}

function renderCartSidebar() {
    if (state.cart.length === 0) {
        elements.cartItemsContainer.innerHTML = `
            <div class="cart-empty-state">
                <i data-lucide="shopping-cart"></i>
                <p>Your shopping cart is empty.</p>
                <button id="cart-empty-shop-btn-inner" class="btn btn-primary btn-sm">Explore Products</button>
            </div>
        `;
        elements.cartSidebarFooter.classList.add('hidden');
        lucide.createIcons();
        
        document.getElementById('cart-empty-shop-btn-inner').addEventListener('click', () => {
            elements.cartSidebar.classList.add('hidden');
        });
        return;
    }
    
    elements.cartSidebarFooter.classList.remove('hidden');
    
    let subtotal = 0;
    elements.cartItemsContainer.innerHTML = state.cart.map(item => {
        const p = state.products.find(p => p.id === item.product_id);
        if (!p) return '';
        
        const itemTotal = p.price * item.quantity;
        subtotal += itemTotal;
        
        return `
            <div class="cart-item">
                <img src="${p.image_url}" alt="${p.name}" class="cart-item-img">
                <div class="cart-item-details">
                    <h4>${p.name}</h4>
                    <span class="cart-item-price">$${p.price.toFixed(2)}</span>
                    <div class="cart-item-qty-control">
                        <button class="qty-btn qty-minus" data-id="${p.id}">-</button>
                        <span class="qty-val">${item.quantity}</span>
                        <button class="qty-btn qty-plus" data-id="${p.id}">+</button>
                    </div>
                </div>
                <button class="btn-icon cart-item-remove" data-id="${p.id}">
                    <i data-lucide="trash-2"></i>
                </button>
            </div>
        `;
    }).join('');
    
    elements.cartSubtotalVal.textContent = `$${subtotal.toFixed(2)}`;
    lucide.createIcons();
    
    // Add event handlers inside sidebar
    document.querySelectorAll('.qty-minus').forEach(btn => {
        btn.addEventListener('click', () => updateCartQty(btn.dataset.id, -1));
    });
    
    document.querySelectorAll('.qty-plus').forEach(btn => {
        btn.addEventListener('click', () => updateCartQty(btn.dataset.id, 1));
    });
    
    document.querySelectorAll('.cart-item-remove').forEach(btn => {
        btn.addEventListener('click', () => removeCartItem(btn.dataset.id));
    });
}

function updateCartQty(prodId, delta) {
    const product = state.products.find(p => p.id === prodId);
    const item = state.cart.find(item => item.product_id === prodId);
    if (!product || !item) return;
    
    const newQty = item.quantity + delta;
    if (newQty <= 0) {
        removeCartItem(prodId);
    } else {
        if (delta > 0 && newQty > product.stock) {
            showToast(`Only ${product.stock} units available in stock.`, 'warning');
            return;
        }
        item.quantity = newQty;
        saveCart();
        updateCartBadge();
        renderCartSidebar();
    }
}

function removeCartItem(prodId) {
    state.cart = state.cart.filter(item => item.product_id !== prodId);
    saveCart();
    updateCartBadge();
    renderCartSidebar();
    showToast('Item removed from cart.', 'info');
}

// -------------------------------------------------------------
// Billing & Invoice Checkout Flow
// -------------------------------------------------------------

function populateCheckoutDetails() {
    let subtotal = 0;
    
    // Render item summaries
    elements.checkoutItemsSummary.innerHTML = state.cart.map(item => {
        const p = state.products.find(p => p.id === item.product_id);
        if (!p) return '';
        const total = p.price * item.quantity;
        subtotal += total;
        return `
            <div class="checkout-summary-item">
                <span>${p.name} (x${item.quantity})</span>
                <span>$${total.toFixed(2)}</span>
            </div>
        `;
    }).join('');
    
    const taxRate = 0.08;
    const tax = subtotal * taxRate;
    const shipping = subtotal >= 100 ? 0.00 : 9.99;
    const grandTotal = subtotal + tax + shipping;
    
    elements.checkoutSubtotal.textContent = `$${subtotal.toFixed(2)}`;
    elements.checkoutTax.textContent = `$${tax.toFixed(2)}`;
    elements.checkoutShipping.textContent = shipping === 0 ? 'FREE' : `$${shipping.toFixed(2)}`;
    elements.checkoutTotal.textContent = `$${grandTotal.toFixed(2)}`;
    
    // Autofill name from current session if logged in
    if (state.user) {
        elements.checkoutName.value = state.user.name;
    }
}

// -------------------------------------------------------------
// Admin & Sales Analytics Dashboards (Merchant Admin)
// -------------------------------------------------------------

async function loadAdminAnalytics() {
    try {
        const data = await apiRequest('/api/analytics');
        
        // Populate KPIs
        elements.kpiRevenue.textContent = `$${data.kpis.total_revenue.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        elements.kpiOrders.textContent = data.kpis.total_orders;
        elements.kpiAov.textContent = `$${data.kpis.avg_order_value.toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}`;
        
        // Low Stock alert update
        elements.kpiLowStock.textContent = data.kpis.low_stock_count;
        if (data.kpis.low_stock_count > 0) {
            elements.kpiLowStockCard.className = 'kpi-card highlight-danger';
            elements.kpiLowStockDesc.textContent = `${data.kpis.low_stock_count} items need urgent restock`;
            elements.kpiLowStockDesc.className = 'kpi-stat text-danger';
        } else {
            elements.kpiLowStockCard.className = 'kpi-card';
            elements.kpiLowStockDesc.textContent = 'All products healthy stock';
            elements.kpiLowStockDesc.className = 'kpi-stat text-success';
        }
        
        // Render Charts
        renderRevenueTrendChart(data.charts.sales_trend);
        renderCategorySalesChart(data.charts.category_sales);
        renderTopProductsChart(data.charts.top_products);
        
        // Render Inventory Details
        renderInventoryTable();
        
    } catch (e) {
        showToast('Error loading store analytics. Ensure admin credentials.', 'error');
    }
}

// CHART 1: Sales / Revenue Trend Chart
function renderRevenueTrendChart(chartData) {
    if (state.charts.revenueTrend) {
        state.charts.revenueTrend.destroy();
    }
    
    const ctx = document.getElementById('revenueTrendChart').getContext('2d');
    
    // Create soft gradient for line chart fill
    const grad = ctx.createLinearGradient(0, 0, 0, 300);
    grad.addColorStop(0, 'rgba(110, 68, 255, 0.4)');
    grad.addColorStop(1, 'rgba(110, 68, 255, 0.0)');
    
    state.charts.revenueTrend = new Chart(ctx, {
        type: 'line',
        data: {
            labels: chartData.labels,
            datasets: [
                {
                    label: 'Monthly Revenue ($)',
                    data: chartData.revenue,
                    borderColor: '#6e44ff',
                    borderWidth: 3,
                    backgroundColor: grad,
                    fill: true,
                    tension: 0.35,
                    yAxisID: 'y'
                },
                {
                    label: 'Orders Count',
                    data: chartData.orders,
                    borderColor: '#14d1b2',
                    borderWidth: 2,
                    borderDash: [5, 5],
                    backgroundColor: 'transparent',
                    pointBackgroundColor: '#14d1b2',
                    yAxisID: 'y1'
                }
            ]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    labels: { color: '#a0aec0', font: { family: 'Inter', weight: 500 } }
                }
            },
            scales: {
                x: {
                    grid: { color: '#2d3748' },
                    ticks: { color: '#a0aec0' }
                },
                y: {
                    type: 'linear',
                    display: true,
                    position: 'left',
                    grid: { color: '#2d3748' },
                    ticks: { color: '#a0aec0' }
                },
                y1: {
                    type: 'linear',
                    display: true,
                    position: 'right',
                    grid: { drawOnChartArea: false }, // Avoid duplicate lines
                    ticks: { color: '#a0aec0' }
                }
            }
        }
    });
}

// CHART 2: Doughnut Category Performance Chart
function renderCategorySalesChart(chartData) {
    if (state.charts.categorySales) {
        state.charts.categorySales.destroy();
    }
    
    const ctx = document.getElementById('categorySalesChart').getContext('2d');
    
    state.charts.categorySales = new Chart(ctx, {
        type: 'doughnut',
        data: {
            labels: chartData.labels,
            datasets: [{
                data: chartData.data,
                backgroundColor: [
                    '#6e44ff', // Purple
                    '#14d1b2', // Teal
                    '#3498db', // Blue
                    '#f1c40f', // Yellow
                    '#e74c3c'  // Red
                ],
                borderWidth: 2,
                borderColor: '#111827'
            }]
        },
        options: {
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: {
                    position: 'bottom',
                    labels: { color: '#a0aec0', font: { family: 'Inter', weight: 500 } }
                }
            }
        }
    });
}

// CHART 3: Top Selling Products horizontal bar chart
function renderTopProductsChart(chartData) {
    if (state.charts.topProducts) {
        state.charts.topProducts.destroy();
    }
    
    const ctx = document.getElementById('topProductsChart').getContext('2d');
    
    state.charts.topProducts = new Chart(ctx, {
        type: 'bar',
        data: {
            labels: chartData.labels,
            datasets: [{
                label: 'Units Sold',
                data: chartData.quantities,
                backgroundColor: 'rgba(20, 209, 178, 0.85)',
                borderColor: '#14d1b2',
                borderWidth: 1,
                borderRadius: 5
            }]
        },
        options: {
            indexAxis: 'y',
            responsive: true,
            maintainAspectRatio: false,
            plugins: {
                legend: { display: false }
            },
            scales: {
                x: {
                    grid: { color: '#2d3748' },
                    ticks: { color: '#a0aec0' }
                },
                y: {
                    grid: { color: '#2d3748' },
                    ticks: { color: '#a0aec0', font: { size: 10 } }
                }
            }
        }
    });
}

// -------------------------------------------------------------
// Inventory Management Logic (Admin CRUD Panels)
// -------------------------------------------------------------

function renderInventoryTable() {
    elements.inventoryTableBody.innerHTML = state.products.map(p => {
        let badgeClass = 'badge-green';
        if (p.stock === 0) badgeClass = 'badge-black';
        else if (p.stock < 10) badgeClass = 'badge-red';
        else if (p.stock < 20) badgeClass = 'badge-yellow';
        
        return `
            <tr>
                <td><code>${p.sku}</code></td>
                <td>
                    <div class="inventory-product-cell">
                        <img src="${p.image_url}" alt="${p.name}" class="inventory-product-img">
                        <div class="inventory-product-info">
                            <strong>${p.name}</strong>
                            <span>ID: ${p.id}</span>
                        </div>
                    </div>
                </td>
                <td>${p.category}</td>
                <td>$${p.price.toFixed(2)}</td>
                <td>
                    <span class="stock-badge ${badgeClass}">
                        ${p.stock === 0 ? 'Out of Stock' : `${p.stock} Units`}
                    </span>
                </td>
                <td>
                    <div class="action-buttons">
                        <button class="btn-icon-action edit-action edit-product-btn" data-id="${p.id}" title="Edit details">
                            <i data-lucide="edit-3"></i>
                        </button>
                        <button class="btn-icon-action delete-action delete-product-btn" data-id="${p.id}" title="Remove Product">
                            <i data-lucide="trash-2"></i>
                        </button>
                    </div>
                </td>
            </tr>
        `;
    }).join('');
    
    lucide.createIcons();
    
    // Add Click Listeners for Edit & Delete inside inventory table
    document.querySelectorAll('.edit-product-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            openProductEditor(btn.dataset.id);
        });
    });
    
    document.querySelectorAll('.delete-product-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            deleteProduct(btn.dataset.id);
        });
    });
}

function openProductEditor(prodId = '') {
    // Show Modal Overlay
    elements.modalContainer.classList.remove('hidden');
    elements.loginModal.classList.add('hidden');
    elements.checkoutModal.classList.add('hidden');
    elements.receiptModal.classList.add('hidden');
    elements.productEditorModal.classList.remove('hidden');
    
    elements.productEditorError.classList.add('hidden');
    elements.productForm.reset();
    
    if (prodId) {
        // Edit Mode
        const p = state.products.find(p => p.id === prodId);
        if (!p) return;
        
        elements.productEditorTitle.textContent = 'Edit Product Catalog Item';
        elements.editProductId.value = p.id;
        elements.productName.value = p.name;
        elements.productSku.value = p.sku;
        elements.productCategory.value = p.category;
        elements.productPrice.value = p.price;
        elements.productStock.value = p.stock;
        elements.productDescription.value = p.description;
        elements.productImage.value = p.image_url;
        elements.productEditorSubmitBtn.textContent = 'Apply Updates';
    } else {
        // Add Mode
        elements.productEditorTitle.textContent = 'Add New Product to Catalog';
        elements.editProductId.value = '';
        elements.productEditorSubmitBtn.textContent = 'Publish Product';
    }
}

async function saveProduct(e) {
    e.preventDefault();
    elements.productEditorError.classList.add('hidden');
    
    const prodId = elements.editProductId.value;
    const prodData = {
        name: elements.productName.value,
        sku: elements.productSku.value,
        category: elements.productCategory.value,
        price: parseFloat(elements.productPrice.value),
        stock: parseInt(elements.productStock.value),
        description: elements.productDescription.value,
        image_url: elements.productImage.value
    };
    
    try {
        let result;
        if (prodId) {
            // PUT request to update
            result = await apiRequest(`/api/products/${prodId}`, {
                method: 'PUT',
                body: JSON.stringify(prodData)
            });
            showToast(`Product "${result.product.name}" updated.`, 'success');
        } else {
            // POST request to create
            result = await apiRequest('/api/products', {
                method: 'POST',
                body: JSON.stringify(prodData)
            });
            showToast(`Product "${result.product.name}" added to catalog.`, 'success');
        }
        
        // Refresh catalog & state
        elements.modalContainer.classList.add('hidden');
        await loadProducts();
        
        if (state.user && state.user.role === 'admin') {
            await loadAdminAnalytics();
        }
        
    } catch (err) {
        elements.productEditorError.textContent = err.message || 'Error saving product details.';
        elements.productEditorError.classList.remove('hidden');
    }
}

async function deleteProduct(prodId) {
    const product = state.products.find(p => p.id === prodId);
    if (!product) return;
    
    if (!confirm(`Are you sure you want to permanently delete "${product.name}"? This removes it from store shelf.`)) {
        return;
    }
    
    try {
        await apiRequest(`/api/products/${prodId}`, {
            method: 'DELETE'
        });
        showToast('Product successfully removed.', 'info');
        await loadProducts();
        
        if (state.user && state.user.role === 'admin') {
            await loadAdminAnalytics();
        }
    } catch (err) {
        showToast(err.message || 'Failed to delete product.', 'error');
    }
}

// -------------------------------------------------------------
// Interactive UI Event Listeners Setup
// -------------------------------------------------------------

function registerEventListeners() {
    // 1. View Toggles (Storefront vs. Admin Dashboard)
    elements.navStoreBtn.addEventListener('click', () => {
        elements.navStoreBtn.classList.add('active');
        elements.navAdminBtn.classList.remove('active');
        elements.storefrontView.classList.add('active');
        elements.adminView.classList.remove('active');
        state.currentView = 'store';
        loadProducts(); // Sync catalog
    });
    
    elements.navAdminBtn.addEventListener('click', () => {
        elements.navStoreBtn.classList.remove('active');
        elements.navAdminBtn.classList.add('active');
        elements.storefrontView.classList.remove('active');
        elements.adminView.classList.add('active');
        state.currentView = 'admin';
        
        if (state.user && state.user.role === 'admin') {
            loadAdminAnalytics();
        }
    });
    
    // Shortcuts / Triggers
    elements.adminLoginShortcutBtn.addEventListener('click', () => {
        openModal('login');
    });
    
    elements.loginTriggerBtn.addEventListener('click', () => {
        openModal('login');
    });
    
    elements.addProductBtn.addEventListener('click', () => {
        openProductEditor();
    });
    
    // 2. Modals Closing Click Handler
    document.querySelectorAll('.modal-close, .modal-cancel').forEach(btn => {
        btn.addEventListener('click', () => {
            elements.modalContainer.classList.add('hidden');
        });
    });
    
    // 3. Search & Filter Listeners
    elements.catalogSearch.addEventListener('input', () => {
        renderCatalog();
    });
    
    elements.categoryFilters.querySelectorAll('.filter-btn').forEach(btn => {
        btn.addEventListener('click', () => {
            elements.categoryFilters.querySelector('.filter-btn.active').classList.remove('active');
            btn.classList.add('active');
            renderCatalog();
        });
    });
    
    // 4. Cart Sidebar Toggle Event Handlers
    elements.cartToggleBtn.addEventListener('click', () => {
        renderCartSidebar();
        elements.cartSidebar.classList.remove('hidden');
    });
    
    elements.cartSidebarClose.addEventListener('click', () => {
        elements.cartSidebar.classList.add('hidden');
    });
    
    elements.cartClearBtn.addEventListener('click', () => {
        state.cart = [];
        saveCart();
        updateCartBadge();
        renderCartSidebar();
        showToast('Shopping cart cleared.', 'info');
    });
    
    elements.cartCheckoutBtn.addEventListener('click', () => {
        elements.cartSidebar.classList.add('hidden');
        openModal('checkout');
    });
    
    // 5. Submit Event Handlers (Forms)
    elements.loginForm.addEventListener('submit', handleLogin);
    elements.productForm.addEventListener('submit', saveProduct);
    elements.checkoutForm.addEventListener('submit', handleCheckoutSubmit);
    
    elements.logoutBtn.addEventListener('click', handleLogout);
    
    elements.receiptCloseBtn.addEventListener('click', () => {
        elements.modalContainer.classList.add('hidden');
    });
}

function openModal(modalType) {
    elements.modalContainer.classList.remove('hidden');
    elements.loginModal.classList.add('hidden');
    elements.productEditorModal.classList.add('hidden');
    elements.checkoutModal.classList.add('hidden');
    elements.receiptModal.classList.add('hidden');
    
    if (modalType === 'login') {
        elements.loginError.classList.add('hidden');
        elements.loginForm.reset();
        elements.loginModal.classList.remove('hidden');
    } else if (modalType === 'checkout') {
        elements.checkoutError.classList.add('hidden');
        elements.checkoutForm.reset();
        populateCheckoutDetails();
        elements.checkoutModal.classList.remove('hidden');
    }
}

// Auth Handlers
async function handleLogin(e) {
    e.preventDefault();
    elements.loginError.classList.add('hidden');
    
    const u = elements.loginUsername.value.trim();
    const p = elements.loginPassword.value;
    
    try {
        const data = await apiRequest('/api/login', {
            method: 'POST',
            body: JSON.stringify({ username: u, password: p })
        });
        
        state.user = data.user;
        renderUserMenu();
        elements.modalContainer.classList.add('hidden');
        showToast(`Welcome back, ${state.user.name}!`, 'success');
        
    } catch (err) {
        elements.loginError.textContent = err.message || 'Login failed.';
        elements.loginError.classList.remove('hidden');
    }
}

async function handleLogout() {
    try {
        await apiRequest('/api/logout', { method: 'POST' });
        showToast('Logged out successfully.', 'info');
        state.user = null;
        renderGuestMenu();
        
        // Redirect back to storefront if currently viewing admin dashboard
        if (state.currentView === 'admin') {
            elements.navStoreBtn.click();
        }
    } catch (e) {
        showToast('Logout failed.', 'error');
    }
}

// Checkout Submit Handler
async function handleCheckoutSubmit(e) {
    e.preventDefault();
    elements.checkoutError.classList.add('hidden');
    
    const checkoutData = {
        customer_name: elements.checkoutName.value,
        items: state.cart
    };
    
    try {
        const result = await apiRequest('/api/checkout', {
            method: 'POST',
            body: JSON.stringify(checkoutData)
        });
        
        // Checkout Successful! Update State
        state.cart = [];
        saveCart();
        updateCartBadge();
        
        // Show receipt in Modal
        showReceipt(result.order);
        
        // Refresh catalog lists (since stocks changed)
        await loadProducts();
        
    } catch (err) {
        elements.checkoutError.textContent = err.message || 'Checkout failed.';
        elements.checkoutError.classList.remove('hidden');
    }
}

function showReceipt(order) {
    // Toggle active receipt modal cards
    elements.loginModal.classList.add('hidden');
    elements.productEditorModal.classList.add('hidden');
    elements.checkoutModal.classList.add('hidden');
    elements.receiptModal.classList.remove('hidden');
    
    // Fill receipt details
    const orderDate = new Date(order.date);
    elements.receiptDate.textContent = orderDate.toLocaleString();
    elements.receiptOrderId.textContent = order.id;
    elements.receiptCustomerName.textContent = order.customer_name;
    
    elements.receiptItemsList.innerHTML = order.items.map(item => `
        <div class="receipt-item-row">
            <span>${item.name} x${item.quantity}</span>
            <span>$${(item.price * item.quantity).toFixed(2)}</span>
        </div>
    `).join('');
    
    elements.receiptSubtotal.textContent = `$${order.subtotal.toFixed(2)}`;
    elements.receiptTax.textContent = `$${order.tax.toFixed(2)}`;
    elements.receiptShipping.textContent = order.shipping === 0 ? 'FREE' : `$${order.shipping.toFixed(2)}`;
    elements.receiptTotal.textContent = `$${order.total.toFixed(2)}`;
    
    showToast(`Order ${order.id} placed successfully!`, 'success');
}
