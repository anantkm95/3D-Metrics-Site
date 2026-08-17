const galleryJsonPath = 'assets/gallery.json';
const whatsappNumber = '917819816636';
const catalogStorageKey = '3d_metrics_custom_catalog';
const adminLoginStorageKey = '3d_metrics_admin_logged_in';
const ADMIN_PASSCODE = 'Hosting@12345';

let catalogData = [];
let currentUploadedImageDataUrl = '';

function escapeHtml(str) {
  return String(str || '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function isAdminLoggedIn() {
  return localStorage.getItem(adminLoginStorageKey) === 'true';
}

function checkAdminUIState() {
  const loggedIn = isAdminLoggedIn();
  const adminBar = document.getElementById('adminBar');
  const adminBtnText = document.getElementById('adminBtnText');

  if (adminBar) adminBar.style.display = loggedIn ? 'flex' : 'none';
  if (adminBtnText) adminBtnText.textContent = loggedIn ? 'Admin Active 🔐' : 'Studio Admin 🔐';
}

function sendOrderForm(event) {
  event.preventDefault();
  const name = document.getElementById('name').value.trim();
  const phone = document.getElementById('phone').value.trim();
  const gift = document.getElementById('gift').value;
  const qty = document.getElementById('qty').value;
  const msg = document.getElementById('msg').value.trim();

  let text = `Hi 3D Metrics, I'd like to place an order:\n`;
  text += `Name: ${name}\n`;
  text += `Phone: ${phone}\n`;
  text += `Gift: ${gift} x${qty}\n`;
  if (msg) text += `Details: ${msg}\n`;

  window.open(`https://wa.me/${whatsappNumber}?text=${encodeURIComponent(text)}`, '_blank');
}

async function loadGallery() {
  try {
    const res = await fetch(galleryJsonPath, { cache: 'no-store' });
    if (res.ok) catalogData = await res.json();
  } catch (err) {
    console.warn('Could not fetch gallery JSON:', err);
  }

  const savedCatalog = JSON.parse(localStorage.getItem(catalogStorageKey) || 'null');
  const activeItems = savedCatalog !== null ? savedCatalog : catalogData;

  renderGallery(activeItems);
  setupFilters(activeItems);
  checkAdminUIState();
}

function getActiveCatalog() {
  const savedCatalog = JSON.parse(localStorage.getItem(catalogStorageKey) || 'null');
  return savedCatalog !== null ? savedCatalog : catalogData;
}

function saveCatalog(items) {
  localStorage.setItem(catalogStorageKey, JSON.stringify(items));
  loadGallery();
}

function renderGallery(items) {
  const container = document.getElementById('galGrid');
  if (!container) return;

  if (!items.length) {
    container.innerHTML = `
      <div style="grid-column:1/-1; text-align:center; padding:40px; color:var(--parchment); opacity:.8;">
        No items found in this category.
      </div>`;
    return;
  }

  const adminActive = isAdminLoggedIn();

  container.innerHTML = items.map((item, index) => {
    const badge = item.tag ? `<span class="gal-badge">${escapeHtml(item.tag)}</span>` : '';
    const src = escapeHtml(item.image || item.fallbackImage || 'assets/images/hero-banner.svg');
    const title = escapeHtml(item.title || 'Gift Item');
    const subtitle = escapeHtml(item.subtitle || item.description || '');
    const category = escapeHtml(item.category || '');
    const itemId = item.id || `item-${index}`;

    const adminActions = adminActive ? `
      <div class="admin-card-bar">
        <button class="btn-card-act" type="button" onclick="openEditGiftModal('${itemId}')">✏️ Edit</button>
        <button class="btn-card-act del" type="button" onclick="deleteGiftItem('${itemId}')">🗑️ Delete</button>
      </div>` : '';

    return `
      <div class="gal-card" data-category="${category}">
        <div class="gal-img-wrap">
          ${badge}
          ${adminActions}
          <img src="${src}" alt="${title}" loading="lazy" onerror="this.onerror=null; this.src='${src}';">
        </div>
        <div class="gal-body">
          <h4>${title}</h4>
          <p>${subtitle}</p>
          <button class="btn-card-order" type="button" data-title="${title}" data-category="${category}">Order This Gift →</button>
        </div>
      </div>`;
  }).join('');

  container.querySelectorAll('.btn-card-order').forEach((button) => {
    button.onclick = () => {
      quickOrder(button.dataset.title, button.dataset.category);
    };
  });
}

function setupFilters(allItems) {
  const filterBtns = document.querySelectorAll('.filter-btn');
  filterBtns.forEach((btn) => {
    btn.onclick = () => {
      filterBtns.forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');

      const cat = btn.dataset.category;
      if (cat === 'all') {
        renderGallery(allItems);
      } else if (cat === 'Custom Uploads') {
        const filtered = allItems.filter((item) => item.category === 'Custom Uploads' || item.category === 'Custom Gifts');
        renderGallery(filtered);
      } else {
        const filtered = allItems.filter((item) => item.category === cat);
        renderGallery(filtered);
      }
    };
  });
}

function quickOrder(title, category) {
  const giftSelect = document.getElementById('gift');
  if (giftSelect) {
    let matched = false;
    Array.from(giftSelect.options).forEach((opt) => {
      if (
        opt.text.toLowerCase().includes(category.toLowerCase()) ||
        category.toLowerCase().includes(opt.text.toLowerCase())
      ) {
        giftSelect.value = opt.text;
        matched = true;
      }
    });
    if (!matched) giftSelect.value = 'Something else';
  }

  const msgInput = document.getElementById('msg');
  if (msgInput) {
    msgInput.value = `Interested in ordering: ${title} (${category})`;
  }

  const orderSection = document.getElementById('order');
  if (orderSection) orderSection.scrollIntoView({ behavior: 'smooth' });
}

// ---------- Admin Portal Setup ----------
function setupAdminPortal() {
  const openAdminLoginBtn = document.getElementById('openAdminLoginBtn');
  const adminLoginModal = document.getElementById('adminLoginModal');
  const closeAdminLoginModal = document.getElementById('closeAdminLoginModal');
  const adminLoginForm = document.getElementById('adminLoginForm');
  const loginError = document.getElementById('loginError');

  const adminBar = document.getElementById('adminBar');
  const adminAddGiftBtn = document.getElementById('adminAddGiftBtn');
  const adminExportJsonBtn = document.getElementById('adminExportJsonBtn');
  const adminLogoutBtn = document.getElementById('adminLogoutBtn');

  const adminGiftModal = document.getElementById('adminGiftModal');
  const closeGiftModal = document.getElementById('closeGiftModal');
  const adminGiftForm = document.getElementById('adminGiftForm');
  const dropZone = document.getElementById('dropZone');
  const giftFileInput = document.getElementById('giftFileInput');
  const previewBox = document.getElementById('uploadPreview');

  // Open Login Modal / Scroll
  if (openAdminLoginBtn) {
    openAdminLoginBtn.onclick = () => {
      if (isAdminLoggedIn()) {
        const gal = document.getElementById('gallery');
        if (gal) gal.scrollIntoView({ behavior: 'smooth' });
      } else {
        adminLoginModal.style.display = 'flex';
      }
    };
  }

  if (closeAdminLoginModal) closeAdminLoginModal.onclick = () => adminLoginModal.style.display = 'none';

  const togglePassEye = document.getElementById('togglePassEye');
  const adminPasscode = document.getElementById('adminPasscode');
  const eyeIcon = document.getElementById('eyeIcon');

  if (togglePassEye && adminPasscode) {
    togglePassEye.onclick = () => {
      const isPass = adminPasscode.type === 'password';
      adminPasscode.type = isPass ? 'text' : 'password';
      if (eyeIcon) {
        eyeIcon.innerHTML = isPass ? `
          <path d="M17.94 17.94A10.07 10.07 0 0 1 12 20c-7 0-11-8-11-8a18.45 18.45 0 0 1 5.06-5.94M9.9 4.24A9.12 9.12 0 0 1 12 4c7 0 11 8 11 8a18.5 18.5 0 0 1-2.16 3.19m-6.72-1.07a3 3 0 1 1-4.24-4.24"></path>
          <line x1="1" y1="1" x2="23" y2="23"></line>
        ` : `
          <path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"></path>
          <circle cx="12" cy="12" r="3"></circle>
        `;
      }
    };
  }

  if (adminLoginForm) {
    adminLoginForm.onsubmit = (e) => {
      e.preventDefault();
      const code = document.getElementById('adminPasscode').value;
      if (code === ADMIN_PASSCODE) {
        localStorage.setItem(adminLoginStorageKey, 'true');
        adminLoginModal.style.display = 'none';
        adminLoginForm.reset();
        if (loginError) loginError.style.display = 'none';
        loadGallery();
        alert('🔐 Studio Admin Mode Unlocked! You can now Add, Edit, or Delete items.');
      } else {
        if (loginError) loginError.style.display = 'block';
      }
    };
  }

  if (adminLogoutBtn) {
    adminLogoutBtn.onclick = () => {
      localStorage.removeItem(adminLoginStorageKey);
      loadGallery();
      alert('Logged out of Admin Mode.');
    };
  }

  if (adminExportJsonBtn) {
    adminExportJsonBtn.onclick = () => {
      const catalog = getActiveCatalog();
      const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(catalog, null, 2));
      const downloadAnchor = document.createElement('a');
      downloadAnchor.setAttribute("href", dataStr);
      downloadAnchor.setAttribute("download", "gallery.json");
      document.body.appendChild(downloadAnchor);
      downloadAnchor.click();
      downloadAnchor.remove();
    };
  }

  // Add Item Modal
  if (adminAddGiftBtn) {
    adminAddGiftBtn.onclick = () => {
      document.getElementById('giftModalTitle').textContent = 'Add New Gift Item';
      document.getElementById('submitGiftBtn').textContent = 'Save & Add Item';
      adminGiftForm.reset();
      document.getElementById('editItemId').value = '';
      currentUploadedImageDataUrl = '';
      previewBox.innerHTML = '';
      adminGiftModal.style.display = 'flex';
    };
  }

  if (closeGiftModal) closeGiftModal.onclick = () => adminGiftModal.style.display = 'none';

  window.onclick = (e) => {
    if (e.target === adminLoginModal) adminLoginModal.style.display = 'none';
    if (e.target === adminGiftModal) adminGiftModal.style.display = 'none';
  };

  // Drag & drop file reader
  if (dropZone && giftFileInput) {
    dropZone.onclick = () => giftFileInput.click();
    dropZone.ondragover = (e) => { e.preventDefault(); dropZone.classList.add('drag-over'); };
    dropZone.ondragleave = () => dropZone.classList.remove('drag-over');
    dropZone.ondrop = (e) => {
      e.preventDefault();
      dropZone.classList.remove('drag-over');
      if (e.dataTransfer.files.length) handleSingleFile(e.dataTransfer.files[0]);
    };
    giftFileInput.onchange = () => {
      if (giftFileInput.files.length) handleSingleFile(giftFileInput.files[0]);
    };
  }

  function handleSingleFile(file) {
    if (!file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      currentUploadedImageDataUrl = e.target.result;
      previewBox.innerHTML = `<img src="${currentUploadedImageDataUrl}" class="preview-thumb" style="width:90px; height:90px; border-radius:8px; object-fit:cover;">`;
    };
    reader.readAsDataURL(file);
  }

  if (adminGiftForm) {
    adminGiftForm.onsubmit = (e) => {
      e.preventDefault();
      const itemId = document.getElementById('editItemId').value;
      const title = document.getElementById('uploadTitle').value.trim();
      const category = document.getElementById('uploadCategory').value;
      const tag = document.getElementById('uploadTag').value;
      const subtitle = document.getElementById('uploadSubtitle').value.trim();
      const desc = document.getElementById('uploadDesc').value.trim();
      const manualUrl = document.getElementById('uploadImageUrl').value.trim();

      const finalImage = currentUploadedImageDataUrl || manualUrl || 'assets/images/hero-banner.svg';

      let catalog = getActiveCatalog();

      if (itemId) {
        // Edit existing item
        const idx = catalog.findIndex((it, i) => (it.id || `item-${i}`) == itemId);
        if (idx !== -1) {
          catalog[idx].title = title;
          catalog[idx].category = category;
          catalog[idx].tag = tag;
          catalog[idx].subtitle = subtitle;
          catalog[idx].description = desc;
          catalog[idx].image = finalImage;
          catalog[idx].fallbackImage = finalImage;
        }
      } else {
        // Add new item
        const newItem = {
          id: 'item-' + Date.now(),
          title,
          category,
          tag: tag || 'New',
          subtitle,
          description: desc,
          image: finalImage,
          fallbackImage: finalImage
        };
        catalog.unshift(newItem);
      }

      saveCatalog(catalog);
      adminGiftForm.reset();
      currentUploadedImageDataUrl = '';
      previewBox.innerHTML = '';
      adminGiftModal.style.display = 'none';
      alert('Catalog successfully updated!');
    };
  }

  // Keyboard shortcut Ctrl + Shift + A
  document.addEventListener('keydown', (e) => {
    if (e.ctrlKey && e.shiftKey && e.key.toLowerCase() === 'a') {
      e.preventDefault();
      if (!isAdminLoggedIn()) {
        adminLoginModal.style.display = 'flex';
      } else {
        alert('Studio Admin Mode is currently ACTIVE.');
      }
    }
  });
}

// Global functions for inline card handlers
window.openEditGiftModal = function (itemId) {
  const catalog = getActiveCatalog();
  const itemIndex = catalog.findIndex((it, idx) => (it.id || `item-${idx}`) == itemId);
  if (itemIndex === -1) return;
  const item = catalog[itemIndex];

  document.getElementById('giftModalTitle').textContent = 'Edit Gift Item';
  document.getElementById('submitGiftBtn').textContent = 'Update Gift Item';
  document.getElementById('editItemId').value = itemId;

  document.getElementById('uploadTitle').value = item.title || '';
  document.getElementById('uploadCategory').value = item.category || 'Custom Gifts';
  document.getElementById('uploadTag').value = item.tag || '';
  document.getElementById('uploadSubtitle').value = item.subtitle || '';
  document.getElementById('uploadDesc').value = item.description || '';
  document.getElementById('uploadImageUrl').value = (item.image && !item.image.startsWith('data:')) ? item.image : '';

  currentUploadedImageDataUrl = item.fallbackImage || item.image || '';
  const previewBox = document.getElementById('uploadPreview');
  if (currentUploadedImageDataUrl) {
    previewBox.innerHTML = `<img src="${currentUploadedImageDataUrl}" class="preview-thumb" style="width:90px; height:90px; border-radius:8px; object-fit:cover;">`;
  } else {
    previewBox.innerHTML = '';
  }

  document.getElementById('adminGiftModal').style.display = 'flex';
};

window.deleteGiftItem = function (itemId) {
  if (!confirm("Are you sure you want to delete this gift item from your catalog?")) return;
  let catalog = getActiveCatalog();
  catalog = catalog.filter((it, idx) => (it.id || `item-${idx}`) != itemId);
  saveCatalog(catalog);
};

function setupRevealAnimations() {
  const revealEls = document.querySelectorAll('.service-card, .proc-step');
  const observer = new IntersectionObserver((entries) => {
    entries.forEach((entry) => {
      if (entry.isIntersecting) {
        entry.target.style.opacity = 1;
        entry.target.style.transform = 'translateY(0)';
        observer.unobserve(entry.target);
      }
    });
  }, { threshold: 0.15 });

  revealEls.forEach((el) => {
    el.style.opacity = 0;
    el.style.transform = 'translateY(16px)';
    el.style.transition = 'opacity .6s ease, transform .6s ease';
    observer.observe(el);
  });
}

function setupMobileNavClose() {
  document.querySelectorAll('.nav-links a').forEach((link) => {
    link.addEventListener('click', () => {
      document.querySelector('.nav-links').classList.remove('mobile-open');
      document.querySelector('.menu-btn').classList.remove('is-open');
    });
  });
}

document.addEventListener('DOMContentLoaded', () => {
  const orderForm = document.getElementById('orderForm');
  if (orderForm) orderForm.addEventListener('submit', sendOrderForm);

  setupAdminPortal();
  setupRevealAnimations();
  setupMobileNavClose();
  loadGallery();
});
