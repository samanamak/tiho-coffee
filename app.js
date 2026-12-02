'use strict';

// Учебный демо-сайт. Все действия выполняются только в браузере.
const state = { products: [], category: 'all', query: '', sort: 'popular', cart: {}, favorites: new Set() };
const CATEGORY_NAMES = { coffee: 'Кофе', tea: 'Чай', dessert: 'Десерты', breakfast: 'Завтраки' };
const $ = (selector) => document.querySelector(selector);
const money = (value) => `${Number(value).toLocaleString('ru-RU')} ₽`;

function showToast(message) {
  const node = $('#toast');
  node.textContent = message;
  node.classList.add('visible');
  clearTimeout(showToast.timer);
  showToast.timer = setTimeout(() => node.classList.remove('visible'), 2600);
}

function saveState() {
  try { localStorage.setItem('tiho_cart', JSON.stringify(state.cart));
    localStorage.setItem('tiho_favorites', JSON.stringify([...state.favorites])); }
  catch (error) { console.warn('Локальное сохранение недоступно', error); }
}

function restoreState() {
  try {
    const cart = JSON.parse(localStorage.getItem('tiho_cart') || '{}');
    state.cart = cart && typeof cart === 'object' && !Array.isArray(cart) ? cart : {};
    const fav = JSON.parse(localStorage.getItem('tiho_favorites') || '[]');
    state.favorites = new Set(Array.isArray(fav) ? fav : []);
  } catch (error) { state.cart = {}; state.favorites = new Set(); }
}

function visibleProducts() {
  let items = state.products.filter(p =>
    (state.category === 'all' || p.category === state.category) &&
    `${p.name} ${p.description}`.toLocaleLowerCase('ru').includes(state.query)
  );
  items = [...items];
  if (state.sort === 'price-asc') items.sort((a,b) => a.price - b.price);
  if (state.sort === 'price-desc') items.sort((a,b) => b.price - a.price);
  if (state.sort === 'name') items.sort((a,b) => a.name.localeCompare(b.name, 'ru'));
  if (state.sort === 'popular') items.sort((a,b) => a.popular - b.popular);
  return items;
}

function renderProducts() {
  const items = visibleProducts();
  $('#resultCount').textContent = `Найдено позиций: ${items.length}`;
  $('#emptyState').hidden = items.length > 0;
  $('#productGrid').innerHTML = items.map(p => `
    <article class="product-card" data-product-id="${p.id}">
      <div class="product-art color-${p.color}">
        ${p.badge ? `<span class="product-badge">${p.badge}</span>` : ''}
        <span class="product-emoji" aria-hidden="true">${p.emoji}</span>
        <button type="button" class="fav-btn" data-favorite="${p.id}" aria-pressed="${state.favorites.has(p.id)}" aria-label="${state.favorites.has(p.id) ? 'Убрать из избранного' : 'Добавить в избранное'}: ${p.name}">${state.favorites.has(p.id) ? '♥' : '♡'}</button>
      </div>
      <div class="product-body"><span class="product-category">${CATEGORY_NAMES[p.category]}</span>
        <h3>${p.name}</h3><p>${p.description}</p>
        <div class="product-foot"><span class="product-price">${money(p.price)}</span><button type="button" class="add-btn" data-add="${p.id}" aria-label="Добавить в корзину: ${p.name}">В корзину +</button></div>
      </div>
    </article>`).join('');
}

function changeQuantity(id, delta) {
  const product = state.products.find(p => p.id === id);
  if (!product) return;
  const next = Math.max(0, Math.min(20, (Number(state.cart[id]) || 0) + delta));
  if (next === 0) delete state.cart[id]; else state.cart[id] = next;
  saveState(); renderCart();
}

function renderCart() {
  const itemCount = Object.values(state.cart).reduce((sum,n) => sum + Number(n), 0);
  $('#cartCount').textContent = String(itemCount);
  const entries = Object.entries(state.cart).map(([id,quantity]) => [state.products.find(p => p.id === Number(id)), Number(quantity)]).filter(([p,q]) => p && q > 0);
  const total = entries.reduce((sum,[p,q]) => sum + p.price * q, 0);
  $('#cartTotal').textContent = money(total);
  $('#checkoutBtn').disabled = entries.length === 0;
  $('#cartItems').innerHTML = entries.length ? entries.map(([p,q]) => `
    <div class="cart-item"><span class="cart-item-icon" aria-hidden="true">${p.emoji}</span>
      <div><div class="cart-item-name">${p.name}</div><div class="cart-item-price">${money(p.price)} × ${q}</div></div>
      <div class="qty-controls"><button data-minus="${p.id}" aria-label="Уменьшить количество: ${p.name}">−</button><b>${q}</b><button data-plus="${p.id}" aria-label="Увеличить количество: ${p.name}">+</button></div>
    </div>`).join('') : `<div class="cart-empty"><span aria-hidden="true">☕</span><p>Здесь пока пусто.<br>Самое вкусное — впереди.</p></div>`;
}

let lastFocused = null;
function openCart() {
  lastFocused = document.activeElement;
  $('#cartBackdrop').hidden = false;
  $('#cartDrawer').hidden = false;
  $('#cartDrawer').setAttribute('aria-hidden', 'false');
  document.body.style.overflow = 'hidden';
  $('#closeCart').focus();
}
function closeCart() {
  $('#cartBackdrop').hidden = true;
  $('#cartDrawer').hidden = true;
  $('#cartDrawer').setAttribute('aria-hidden', 'true');
  document.body.style.overflow = '';
  if (lastFocused && typeof lastFocused.focus === 'function') lastFocused.focus();
}

function attachHandlers() {
  $('#filters').addEventListener('click', event => {
    const btn = event.target.closest('[data-category]');
    if (!btn) return;
    state.category = btn.dataset.category;
    document.querySelectorAll('.filter-btn').forEach(button => {
      const active = button === btn;
      button.classList.toggle('active', active);
      button.setAttribute('aria-pressed', String(active));
    });
    renderProducts();
  });
  $('#searchInput').addEventListener('input', event => { state.query = event.target.value.trim().toLocaleLowerCase('ru'); renderProducts(); });
  $('#sortSelect').addEventListener('change', event => { state.sort = event.target.value; renderProducts(); });
  $('#resetFilters').addEventListener('click', () => {
    $('#searchInput').value = ''; state.query = ''; state.category = 'all';
    $('#sortSelect').value = 'popular'; state.sort = 'popular';
    document.querySelectorAll('.filter-btn').forEach(button => {
      const active = button.dataset.category === 'all';
      button.classList.toggle('active', active); button.setAttribute('aria-pressed', String(active));
    });
    renderProducts();
  });
  $('#productGrid').addEventListener('click', event => {
    const add = event.target.closest('[data-add]');
    const fav = event.target.closest('[data-favorite]');
    if (add) { changeQuantity(Number(add.dataset.add), +1); showToast('Добавлено в корзину'); }
    if (fav) {
      const id = Number(fav.dataset.favorite);
      if (state.favorites.has(id)) state.favorites.delete(id); else state.favorites.add(id);
      saveState(); renderProducts();
      showToast(state.favorites.has(id) ? 'Добавлено в избранное' : 'Убрано из избранного');
    }
  });
  $('#cartItems').addEventListener('click', event => {
    const plus = event.target.closest('[data-plus]');
    const minus = event.target.closest('[data-minus]');
    if (plus) changeQuantity(Number(plus.dataset.plus), 1);
    if (minus) changeQuantity(Number(minus.dataset.minus), -1);
  });
  $('#openCart').addEventListener('click', openCart);
  $('#closeCart').addEventListener('click', closeCart);
  $('#cartBackdrop').addEventListener('click', closeCart);
  document.addEventListener('keydown', event => { if (event.key === 'Escape' && !$('#cartDrawer').hidden) closeCart(); });
  $('#checkoutBtn').addEventListener('click', () => {
    if (!Object.keys(state.cart).length) return;
    state.cart = {}; saveState(); renderCart(); closeCart();
    showToast('Демо-заказ оформлен! Оплаты нет.');
  });
}

async function init() {
  restoreState(); attachHandlers();
  try {
    const response = await fetch('catalog.json', { cache: 'no-cache' });
    if (!response.ok) throw new Error('HTTP ' + response.status);
    const data = await response.json();
    if (!Array.isArray(data.products)) throw new Error('Некорректный каталог');
    state.products = data.products;
    renderProducts(); renderCart();
  } catch (error) {
    $('#resultCount').textContent = 'Не удалось загрузить каталог';
    $('#productGrid').innerHTML = '<p>Ошибка загрузки меню. Обновите страницу или проверьте соединение.</p>';
    console.error('Ошибка загрузки каталога:', error);
  }
}

document.addEventListener('DOMContentLoaded', init);
