/* ==========================================================================
   Body Scent - Shared Script across all pages
   ========================================================================== */

document.addEventListener('DOMContentLoaded', () => {
  // 1. Check for Product Listing Page (product.html)
  if (document.getElementById('product-list')) {
    initProductPage();
  }

  // 2. Check for Order Page (order.html)
  if (document.getElementById('orderForm')) {
    initOrderPage();
  }

  // 3. Check for Admin Page (admin.html)
  if (document.getElementById('ordersTable')) {
    initAdminPage();
  }
});

/* ==========================================================================
   1. Product Page Logic (product.html)
   ========================================================================== */
async function initProductPage() {
  const productListEl = document.getElementById('product-list');
  const filterBarEl = document.getElementById('filter-bar');

  const moodLabels = {
    all: 'ทั้งหมด',
    fresh: 'Fresh',
    sweet: 'Sweet',
    confident: 'Confident',
    romance: 'Romance'
  };

  let allProducts = [];

  // Read initial mood from URL query parameter (?mood=xxx)
  const urlParams = new URLSearchParams(window.location.search);
  let currentMood = (urlParams.get('mood') || 'all').toLowerCase();
  if (!moodLabels[currentMood]) {
    currentMood = 'all';
  }

  // Render Filter Buttons
  if (filterBarEl) {
    filterBarEl.innerHTML = Object.entries(moodLabels)
      .map(
        ([key, label]) => `
        <button type="button" class="filter-btn ${key === currentMood ? 'active' : ''}" data-mood="${key}">
          ${key !== 'all' ? `<span class="mood-${key}"><span class="mood-dot"></span></span>` : ''}
          ${label}
        </button>
      `
      )
      .join('');

    filterBarEl.addEventListener('click', (e) => {
      const btn = e.target.closest('.filter-btn');
      if (!btn) return;

      currentMood = btn.dataset.mood;

      // Update active state
      filterBarEl.querySelectorAll('.filter-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      // Update URL parameter cleanly without reloading
      const newUrl = new URL(window.location);
      if (currentMood === 'all') {
        newUrl.searchParams.delete('mood');
      } else {
        newUrl.searchParams.set('mood', currentMood);
      }
      window.history.replaceState({}, '', newUrl);

      renderProducts(allProducts, currentMood);
    });
  }

  // Render Product Cards
  function renderProducts(products, moodFilter) {
    const filtered =
      moodFilter === 'all'
        ? products
        : products.filter((item) => item.mood && item.mood.toLowerCase() === moodFilter);

    if (filtered.length === 0) {
      productListEl.innerHTML = `<p style="grid-column: 1 / -1; text-align: center; color: var(--text-secondary);">ไม่พบสินค้าในหมวดหมู่นี้</p>`;
      return;
    }

    productListEl.innerHTML = filtered
      .map((product) => {
        const moodKey = (product.mood || '').toLowerCase();
        const moodDisplay = moodLabels[moodKey] || product.mood;
        const typeLabel = product.type === 'rollon' ? 'Roll-On' : 'Body Spray';
        const orderUrl = `order.html?item=${encodeURIComponent(product.name)}&price=${encodeURIComponent(product.price)}`;

        return `
          <article class="product-card mood-${moodKey}">
            <div class="product-image-wrap">
              <span class="product-badge">${typeLabel} · ${escapeHtml(product.size || '')}</span>
              <img src="${escapeHtml(product.image)}" alt="${escapeHtml(product.name)}" loading="lazy" />
            </div>
            <div class="product-info">
              <div class="product-mood-label">
                <span class="mood-dot"></span>
                <span class="mood-text">${escapeHtml(moodDisplay)}</span>
              </div>
              <h3 class="product-title">${escapeHtml(product.name)}</h3>
              <p class="product-desc">${escapeHtml(product.description)}</p>
              <div class="product-footer">
                <span class="product-price">฿${Number(product.price).toLocaleString('th-TH')}</span>
                <a href="${orderUrl}" class="btn btn-sm">สั่งซื้อ</a>
              </div>
            </div>
          </article>
        `;
      })
      .join('');
  }

  // Fetch products.json
  try {
    const response = await fetch('products.json');
    if (!response.ok) throw new Error(`HTTP error! status: ${response.status}`);
    allProducts = await response.json();
    renderProducts(allProducts, currentMood);
  } catch (error) {
    console.error('Error loading products.json:', error);
    productListEl.innerHTML = `<p style="grid-column: 1 / -1; text-align: center; color: var(--text-secondary);">ไม่สามารถโหลดรายการสินค้าได้ กรุณาลองใหม่อีกครั้ง</p>`;
  }
}

/* ==========================================================================
   2. Order Page Logic (order.html)
   ========================================================================== */
function initOrderPage() {
  const orderForm = document.getElementById('orderForm');
  const itemsInput = document.getElementById('items');
  const totalInput = document.getElementById('total');

  // Read item & price from URL parameters and always populate both fields
  const urlParams = new URLSearchParams(window.location.search);
  const itemParam = urlParams.get('item');
  const priceParam = urlParams.get('price');

  if (itemsInput) {
    itemsInput.value = itemParam !== null ? itemParam : '';
  }

  if (totalInput) {
    totalInput.value = priceParam !== null ? priceParam : '';
  }

  // Handle Form Submission
  orderForm.addEventListener('submit', (e) => {
    e.preventDefault();

    const customerNameEl = document.getElementById('customerName') || orderForm.elements['customerName'];
    const contactEl = document.getElementById('contact') || orderForm.elements['contact'];
    const noteEl = document.getElementById('note') || orderForm.elements['note'];

    const payload = {
      customerName: customerNameEl ? customerNameEl.value.trim() : '',
      contact: contactEl ? contactEl.value.trim() : '',
      items: itemsInput ? itemsInput.value.trim() : '',
      total: totalInput ? totalInput.value.trim() : '',
      note: noteEl ? noteEl.value.trim() : '',
      timestamp: new Date().toISOString()
    };

    try {
      const existingRaw = localStorage.getItem('bodyScentOrders');
      const orders = existingRaw ? JSON.parse(existingRaw) : [];
      const orderList = Array.isArray(orders) ? orders : [];

      orderList.push(payload);
      localStorage.setItem('bodyScentOrders', JSON.stringify(orderList));

      window.location.href = 'thankyou.html';
    } catch (error) {
      console.error('Failed to save order to localStorage:', error);
      alert('เกิดข้อผิดพลาดในการบันทึกคำสั่งซื้อ กรุณาลองใหม่อีกครั้ง');
    }
  });
}

/* ==========================================================================
   3. Admin Page Logic (admin.html)
   ========================================================================== */
function initAdminPage() {
  const tableBody = document.querySelector('#ordersTable tbody');
  if (!tableBody) return;

  let orders = [];
  try {
    const rawData = localStorage.getItem('bodyScentOrders');
    const parsed = rawData ? JSON.parse(rawData) : [];
    orders = Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('Failed to parse bodyScentOrders:', error);
    orders = [];
  }

  if (orders.length === 0) {
    tableBody.innerHTML = `
      <tr>
        <td colspan="6" style="text-align: center; padding: 2.5rem; color: var(--text-secondary);">
          ยังไม่มีคำสั่งซื้อ
        </td>
      </tr>
    `;
    return;
  }

  // Sort by latest timestamp first
  const sortedOrders = [...orders].sort((a, b) => {
    const timeA = a.timestamp ? new Date(a.timestamp).getTime() : 0;
    const timeB = b.timestamp ? new Date(b.timestamp).getTime() : 0;
    return timeB - timeA;
  });

  tableBody.innerHTML = sortedOrders
    .map((order) => {
      const formattedDate = order.timestamp
        ? new Date(order.timestamp).toLocaleString('th-TH')
        : '-';
      const totalFormatted =
        order.total !== undefined && order.total !== null && order.total !== '' && !isNaN(Number(order.total))
          ? `฿${Number(order.total).toLocaleString('th-TH')}`
          : escapeHtml(String(order.total || '-'));

      return `
        <tr>
          <td>${escapeHtml(formattedDate)}</td>
          <td>${escapeHtml(order.customerName || '-')}</td>
          <td>${escapeHtml(order.contact || '-')}</td>
          <td>${escapeHtml(order.items || '-')}</td>
          <td>${totalFormatted}</td>
          <td>${escapeHtml(order.note || '-')}</td>
        </tr>
      `;
    })
    .join('');
}

/* ==========================================================================
   Utility: Escape HTML to prevent XSS
   ========================================================================== */
function escapeHtml(str) {
  if (typeof str !== 'string') return '';
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}
