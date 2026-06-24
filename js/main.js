(function () {
  'use strict';

  const WHATSAPP_NUMBER = '543804136463';
  const PRICE = 2500;
  const PREMIUM_PRICE = 2800;

  const PRODUCTS = {
    1: { id: 1, name: 'Chispas de chocolate', price: PRICE },
    2: { id: 2, name: 'Avena', price: PRICE },
    3: { id: 3, name: 'Red velvet', price: PRICE },
    4: { id: 4, name: 'Chocolate blanco', price: PRICE },
    5: { id: 5, name: 'Chocolate negro', price: PRICE },
    6: { id: 6, name: 'Pistacho', price: PRICE },
    7: { id: 7, name: 'Nutella', price: PREMIUM_PRICE },
    8: { id: 8, name: 'Oreo', price: PREMIUM_PRICE },
    9: { id: 9, name: 'Dulce de leche', price: PRICE }
  };

  const STORAGE_KEY = 'cookieManiaCart';

  let cart = loadCart();

  const $ = (sel) => document.querySelector(sel);
  const $$ = (sel) => document.querySelectorAll(sel);

  const cartBtn = $('#cartBtn');
  const cartClose = $('#cartClose');
  const cartDrawer = $('#cartDrawer');
  const cartOverlay = $('#overlay');
  const cartItems = $('#cartItems');
  const cartEmpty = $('#cartEmpty');
  const cartFooter = $('#cartFooter');
  const cartTotal = $('#cartTotal');
  const cartCount = $('#cartCount');
  const checkoutBtn = $('#checkoutBtn');
  const orderForm = $('#orderForm');
  const orderFormEl = $('#orderFormEl');
  const orderBack = $('#orderBack');
  const confirmModal = $('#confirmModal');
  const confirmClose = $('#confirmClose');
  const menuBtn = $('#menuBtn');
  const mainNav = $('#mainNav');

  function loadCart() {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return parsed
        .filter((item) => PRODUCTS[item.id])
        .map((item) => ({
          id: item.id,
          name: PRODUCTS[item.id].name,
          price: PRODUCTS[item.id].price,
          qty: item.qty
        }));
    } catch {
      return [];
    }
  }

  function saveCart() {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(cart));
    } catch (e) {
      console.warn('No se pudo guardar el carrito en localStorage', e);
    }
  }

  function formatPrice(amount) {
    return '$' + amount.toLocaleString('es-AR');
  }

  function getTotalItems() {
    return cart.reduce((sum, item) => sum + item.qty, 0);
  }

  function calculateTotal() {
    return cart.reduce((sum, item) => sum + item.price * item.qty, 0);
  }

  function buildWhatsAppUrl(message) {
    return `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;
  }

  function buildOrderMessage(name, phone, address, notes) {
    const lines = [
      '🍪 *COOKIE MANIA — Nuevo Pedido*',
      '━━━━━━━━━━━━━━━━━━━━',
      ''
    ];

    lines.push('📋 *Detalle del pedido:*');
    lines.push('');

    cart.forEach((item, i) => {
      const subtotal = item.price * item.qty;
      lines.push(`  ${i + 1}. ${item.name}`);
      lines.push(`      ${item.qty} u. × ${formatPrice(item.price)} = *${formatPrice(subtotal)}*`);
    });

    lines.push('');
    lines.push('━━━━━━━━━━━━━━━━━━━━');
    lines.push(`💰 *TOTAL: ${formatPrice(calculateTotal())}*`);
    lines.push('━━━━━━━━━━━━━━━━━━━━');
    lines.push('');
    lines.push('📦 *Datos de entrega:*');
    lines.push(`  👤 ${name}`);
    lines.push(`  📱 ${phone}`);
    lines.push(`  📍 ${address}`);

    if (notes.trim()) {
      lines.push('');
      lines.push(`💬 *Notas:* ${notes.trim()}`);
    }

    lines.push('');
    lines.push('¡Gracias por elegir Cookie Mania! 🍪✨');

    return lines.join('\n');
  }

  function updateCartCount() {
    const count = getTotalItems();
    cartCount.textContent = count;
    cartCount.style.display = count > 0 ? 'flex' : 'none';
  }

  function triggerCartBounce() {
    cartBtn.classList.remove('is-bouncing');
    void cartBtn.offsetWidth;
    cartBtn.classList.add('is-bouncing');
    cartBtn.addEventListener('animationend', () => {
      cartBtn.classList.remove('is-bouncing');
    }, { once: true });
  }

  function renderCart() {
    cartItems.innerHTML = '';
    const isEmpty = cart.length === 0;

    cartEmpty.hidden = !isEmpty;
    cartFooter.hidden = isEmpty;

    if (isEmpty) return;

    cart.forEach((item) => {
      const li = document.createElement('li');
      li.className = 'cart-item';
      li.dataset.id = item.id;
      li.innerHTML = `
        <div class="cart-item__info">
          <div class="cart-item__name">${item.name}</div>
          <div class="cart-item__price">${formatPrice(item.price)} c/u</div>
        </div>
        <div class="cart-item__qty">
          <button type="button" class="cart-item__qty-btn cart-qty-decrease" aria-label="Disminuir">−</button>
          <span class="cart-item__qty-value">${item.qty}</span>
          <button type="button" class="cart-item__qty-btn cart-qty-increase" aria-label="Aumentar">+</button>
        </div>
        <button type="button" class="cart-item__remove" aria-label="Eliminar">&times;</button>
      `;
      cartItems.appendChild(li);
    });

    cartTotal.textContent = formatPrice(calculateTotal());
  }

  function addToCart(id, qty) {
    const product = PRODUCTS[id];
    if (!product || qty < 1) return;

    const existing = cart.find((item) => item.id === id);
    if (existing) {
      existing.qty += qty;
    } else {
      cart.push({ id: product.id, name: product.name, price: product.price, qty });
    }

    saveCart();
    updateCartCount();
    renderCart();
    showToast(`✓ ${product.name} agregada al carrito`);
    triggerCartBounce();
  }

  function updateQty(id, delta) {
    const item = cart.find((i) => i.id === id);
    if (!item) return;

    item.qty += delta;
    if (item.qty <= 0) {
      removeItem(id);
      return;
    }

    saveCart();
    updateCartCount();
    renderCart();
  }

  function removeItem(id) {
    cart = cart.filter((item) => item.id !== id);
    saveCart();
    updateCartCount();
    renderCart();
  }

  function openCart() {
    cartDrawer.hidden = false;
    cartOverlay.hidden = false;
    requestAnimationFrame(() => {
      cartDrawer.classList.add('is-open');
      cartOverlay.classList.add('is-visible');
    });
    document.body.style.overflow = 'hidden';
  }

  function closeCart() {
    cartDrawer.classList.remove('is-open');
    cartOverlay.classList.remove('is-visible');
    orderForm.hidden = true;
    document.body.style.overflow = '';
    setTimeout(() => {
      if (!cartDrawer.classList.contains('is-open')) {
        cartDrawer.hidden = true;
        cartOverlay.hidden = true;
      }
    }, 300);
  }

  function showOrderForm() {
    if (cart.length === 0) {
      showToast('Agrega galletas al carrito primero');
      return;
    }
    orderForm.hidden = false;
  }

  function hideOrderForm() {
    orderForm.hidden = true;
    orderFormEl.reset();
    $$('.form-group input, .form-group textarea').forEach((el) => el.classList.remove('is-invalid'));
  }

  function showConfirmModal() {
    confirmModal.hidden = false;
    requestAnimationFrame(() => confirmModal.classList.add('is-visible'));
  }

  function hideConfirmModal() {
    confirmModal.classList.remove('is-visible');
    setTimeout(() => { confirmModal.hidden = true; }, 300);
  }

  function showToast(message) {
    let toast = $('.toast');
    if (!toast) {
      toast = document.createElement('div');
      toast.className = 'toast';
      document.body.appendChild(toast);
    }
    toast.textContent = message;
    toast.classList.add('is-visible');
    clearTimeout(toast._timer);
    toast._timer = setTimeout(() => toast.classList.remove('is-visible'), 2500);
  }

  function submitOrder(e) {
    e.preventDefault();

    if (cart.length === 0) {
      showToast('Tu carrito está vacío');
      return;
    }

    const name = $('#orderName');
    const phone = $('#orderPhone');
    const address = $('#orderAddress');
    const notes = $('#orderNotes');
    let valid = true;

    [name, phone, address].forEach((field) => {
      field.classList.remove('is-invalid');
      if (!field.value.trim()) {
        field.classList.add('is-invalid');
        valid = false;
      }
    });

    if (!valid) {
      showToast('Completa los campos obligatorios');
      return;
    }

    const message = buildOrderMessage(
      name.value.trim(),
      phone.value.trim(),
      address.value.trim(),
      notes.value
    );

    window.open(buildWhatsAppUrl(message), '_blank', 'noopener');

    cart = [];
    saveCart();
    updateCartCount();
    renderCart();
    hideOrderForm();
    closeCart();
    showConfirmModal();
  }

  function initProductCards() {
    $$('.product-card').forEach((card) => {
      const id = parseInt(card.dataset.id, 10);
      const qtyValue = card.querySelector('.qty-control__value');
      let qty = 1;

      card.querySelector('.qty-decrease').addEventListener('click', () => {
        if (qty > 1) {
          qty--;
          qtyValue.textContent = qty;
        }
      });

      card.querySelector('.qty-increase').addEventListener('click', () => {
        qty++;
        qtyValue.textContent = qty;
      });

      card.querySelector('.add-to-cart').addEventListener('click', () => {
        addToCart(id, qty);
        qty = 1;
        qtyValue.textContent = qty;
        openCart();
      });
    });
  }

  function initCartEvents() {
    cartBtn.addEventListener('click', openCart);
    cartClose.addEventListener('click', closeCart);
    cartOverlay.addEventListener('click', closeCart);

    cartItems.addEventListener('click', (e) => {
      const item = e.target.closest('.cart-item');
      if (!item) return;
      const id = parseInt(item.dataset.id, 10);

      if (e.target.classList.contains('cart-qty-decrease')) updateQty(id, -1);
      if (e.target.classList.contains('cart-qty-increase')) updateQty(id, 1);
      if (e.target.classList.contains('cart-item__remove')) removeItem(id);
    });

    checkoutBtn.addEventListener('click', showOrderForm);
    orderBack.addEventListener('click', hideOrderForm);
    orderFormEl.addEventListener('submit', submitOrder);
    confirmClose.addEventListener('click', hideConfirmModal);
    confirmModal.addEventListener('click', (e) => {
      if (e.target === confirmModal) hideConfirmModal();
    });

    document.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') {
        if (!confirmModal.hidden) hideConfirmModal();
        else if (cartDrawer.classList.contains('is-open')) closeCart();
      }
    });
  }

  function initMobileMenu() {
    menuBtn.addEventListener('click', () => {
      const isOpen = mainNav.classList.toggle('is-open');
      menuBtn.classList.toggle('is-open', isOpen);
      menuBtn.setAttribute('aria-expanded', isOpen);
    });

    $$('.header__link').forEach((link) => {
      link.addEventListener('click', () => {
        mainNav.classList.remove('is-open');
        menuBtn.classList.remove('is-open');
        menuBtn.setAttribute('aria-expanded', 'false');
      });
    });
  }

  function initSmoothScroll() {
    $$('a[href^="#"]').forEach((anchor) => {
      anchor.addEventListener('click', (e) => {
        const href = anchor.getAttribute('href');
        if (href === '#') return;
        const target = document.querySelector(href);
        if (target) {
          e.preventDefault();
          target.scrollIntoView({ behavior: 'smooth' });
        }
      });
    });
  }

  function initScrollReveal() {
    const reveals = document.querySelectorAll('.reveal');
    if (!reveals.length) return;

    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (entry.isIntersecting) {
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      });
    }, { threshold: 0.12, rootMargin: '0px 0px -40px 0px' });

    reveals.forEach((el) => observer.observe(el));
  }

  function init() {
    saveCart();
    initProductCards();
    initCartEvents();
    initMobileMenu();
    initSmoothScroll();
    initScrollReveal();
    updateCartCount();
    renderCart();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
