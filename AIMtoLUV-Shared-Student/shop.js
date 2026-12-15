'use strict';

const categories = {
  all: {name:'전체 상품', sub:{}},
  hair: {name:'헤어', sub:{wash:'세정', style:'스타일링'}},
  skin: {name:'스킨', sub:{clean:'클렌징', moisture:'보습'}},
  makeup: {name:'메이크업', sub:{base:'베이스', lip:'립'}}
};
const audiences = {all:'전체', men:'남성용', women:'여성용', unisex:'공용'};
const byId = new Map(products.map(product => [product.id, product]));
const money = new Intl.NumberFormat('ko-KR');
const won = value => `${money.format(value)}원`;
const $ = id => document.getElementById(id);
const panel = $('panel');
const grid = $('products');
const cards = new Map(grid ? [...grid.children].map(card => [card.dataset.card,card]) : []);
const requestedCategory = new URLSearchParams(location.search).get('category');
const state = {category:Object.hasOwn(categories,requestedCategory) ? requestedCategory : 'all', sub:'all', audience:'all', search:'', sort:'featured'};
const storageKey = 'aimtoluv-demo-v1';

function selectStorage() {
  for (const key of ['localStorage','sessionStorage']) {
    try {
      const candidate = window[key];
      const probe = storageKey + '-check';
      candidate.setItem(probe,'1');
      candidate.removeItem(probe);
      return candidate;
    } catch { /* Continue with the next storage option. */ }
  }
  return null;
}

const storage = selectStorage();
const cart = new Map();
let member = false;

function restoreCart() {
  let saved = {};
  try { saved = JSON.parse(storage?.getItem(storageKey)) || {}; }
  catch { /* Malformed or unavailable storage starts with an empty cart. */ }
  cart.clear();
  for (const [id,qty] of Object.entries(saved.cart || {})) {
    if (byId.has(id) && Number.isInteger(qty) && qty > 0 && qty <= 99) cart.set(id,qty);
  }
  member = saved.member === true;
  updateCartStatus();
}
let checkout = null;
let toastTimer;
let searchTimer;

function saveSession() {
  try { storage?.setItem(storageKey, JSON.stringify({member,cart:Object.fromEntries(cart)})); }
  catch { /* The current page still works when browser storage is unavailable. */ }
  updateCartStatus();
}

function updateCartStatus() {
  $('cart-count').textContent = [...cart.values()].reduce((total, qty) => total + qty, 0);
  $('member').textContent = member ? '가입 상태' : '모의 회원가입';
}


// 4일차 실습에서 false를 true로 바꿉니다. 최초 배포에서는 기록하지 않습니다.
const TRAINING_ENABLED = false;
// 5일차에는 아래 track 함수에서 add_to_cart가 빠지는 이유를 찾습니다.
const TRAINING_STARTER = true;
function track(event, fields = {}) {
  if (!TRAINING_ENABLED) return;
  let log = document.getElementById('event-log');
  if (!log) {
    const details = document.createElement('details');
    details.className = 'events';
    const summary = document.createElement('summary');
    summary.textContent = '실습 이벤트 기록';
    log = document.createElement('ol');
    log.id = 'event-log';
    details.append(summary, log);
    document.querySelector('footer .footer-row')?.append(details);
  }
  if (log) {
    const row = document.createElement('li');
    row.textContent = event;
    log.prepend(row);
    if (log.children.length > 30) log.lastElementChild.remove();
  }
  window.dataLayer = window.dataLayer || [];
  if (fields.ecommerce) window.dataLayer.push({ecommerce:null});
  if (!(TRAINING_STARTER && event === "add_to_cart")) window.dataLayer.push({event, ...fields});
}

function item(product, quantity = 1, index) {
  return {
    item_id:product.id, item_name:product.name, item_brand:'AIMtoLUV',
    item_category:categories[product.category].name, item_category2:categories[product.category].sub[product.sub],
    item_category3:audiences[product.audience], price:product.price, quantity,
    ...(index === undefined ? {} : {index})
  };
}

function listInfo() {
  return {
    item_list_id:[state.category,state.sub,state.audience,state.search ? 'search' : 'browse'].join('_'),
    item_list_name:[categories[state.category].name,categories[state.category].sub[state.sub],state.audience === 'all' ? '' : audiences[state.audience],state.search ? '검색 결과' : ''].filter(Boolean).join(' / ')
  };
}


function chips(options, selected, type) {
  return Object.entries(options).map(([key,label]) => `<button class="chip" data-${type}="${key}" aria-pressed="${key === selected}">${label}</button>`).join('');
}

function renderProducts(record = true) {
  $('shop-title').textContent = categories[state.category].name;
  // Preserve filter nodes so keyboard focus stays on the activated control.
  if (!$('categories').children.length) {
    $('categories').innerHTML = chips(Object.fromEntries(Object.entries(categories).map(([key,value]) => [key,value.name])), state.category, 'category');
    $('audiences').innerHTML = chips(audiences, state.audience, 'audience');
  }
  const subs = $('subcategories');
  if (subs.dataset.category !== state.category) {
    subs.dataset.category = state.category;
    subs.hidden = state.category === 'all';
    subs.innerHTML = subs.hidden ? '' : chips({all:'전체',...categories[state.category].sub}, state.sub, 'sub');
  }
  for (const [id,field] of [['categories','category'],['audiences','audience'],['subcategories','sub']]) {
    for (const button of $(id).children) button.setAttribute('aria-pressed', button.dataset[field] === state[field]);
  }
  const query = state.search.toLowerCase();
  const visible = products.filter(product =>
    (state.category === 'all' || product.category === state.category) &&
    (state.sub === 'all' || product.sub === state.sub) &&
    (state.audience === 'all' || product.audience === state.audience) &&
    `${product.name} ${product.label} ${product.tagline}`.toLowerCase().includes(query));
  if (state.sort !== 'featured') visible.sort((first,second) => (state.sort === 'low' ? 1 : -1) * (first.price - second.price));
  $('result-count').textContent = `${visible.length}개 상품`;
  $('empty').hidden = visible.length > 0;
  const filteredCards = visible.map((product,index) => {
    const card = cards.get(product.id);
    for (const link of card.querySelectorAll('[data-select]')) link.dataset.index = index;
    return card;
  });
  grid.replaceChildren(...filteredCards);
  if (record && visible.length) track("view_item_list",{ecommerce:{...listInfo(),items:visible.map((product,index) => item(product,1,index))}});
}

function cartData() {
  const items = [...cart].map(([id,quantity]) => item(byId.get(id),quantity));
  return {currency:'KRW',value:items.reduce((total, entry) => total + entry.price * entry.quantity, 0),items};
}

function toast(message) {
  clearTimeout(toastTimer);
  $('toast').textContent = message;
  toastTimer = setTimeout(() => { $('toast').textContent = ''; }, 2100);
}

function drawPanel(title, body, focusTitle = true) {
  $('panel-content').innerHTML = `<div class="dialog-head"><h2 id="panel-title" tabindex="-1">${title}</h2><button class="close" data-close aria-label="닫기">×</button></div>${body}`;
  if (!panel.open) panel.showModal();
  if (focusTitle) $('panel-title').focus();
}


function changeCart(id, delta) {
  const product = byId.get(id);
  const previous = cart.get(id) || 0;
  const quantity = previous + delta;
  if (!product || quantity < 0 || quantity > 99) return false;
  if (quantity) cart.set(id,quantity); else cart.delete(id);
  saveSession();
  track(delta > 0 ? "add_to_cart" : "remove_from_cart",{ecommerce:{currency:"KRW",value:product.price * Math.abs(delta),items:[item(product,Math.abs(delta))]}});
  return true;
}

function openCart(record = true, restoreButton) {
  const data = cartData();
  if (record && data.items.length) track("view_cart",{ecommerce:data});
  const rows = data.items.map(entry => `<li><div><strong>${entry.item_name}</strong><p class="muted">${won(entry.price)} × ${entry.quantity}</p></div><div class="qty"><button data-minus="${entry.item_id}" aria-label="${entry.item_name} 수량 줄이기">−</button><span>${entry.quantity}</span><button data-plus="${entry.item_id}" aria-label="${entry.item_name} 수량 늘리기" ${entry.quantity === 99 ? 'disabled' : ''}>+</button></div></li>`).join('');
  drawPanel('장바구니', rows ? `<ul class="cart-list">${rows}</ul><p class="sum">예상 합계 ${won(data.value)}</p><div class="dialog-footer"><button class="primary" data-checkout>모의 주문하기</button><button class="secondary" data-close>쇼핑 계속하기</button></div>` : '<p class="dialog-copy">장바구니가 비어 있어요.</p><div class="dialog-footer"><button class="secondary" data-close>상품 둘러보기</button></div>', !restoreButton);
  if (restoreButton) ($('panel-content').querySelector(restoreButton + ':not(:disabled)') || $('panel-title')).focus();
}

function openMember() {
  const body = member ? '<p class="dialog-copy">이 브라우저에서 모의 가입을 완료했어요.</p><div class="dialog-footer"><button class="secondary" data-reset-member>실습용 가입 상태 초기화</button></div>' : '<p class="dialog-copy">버튼을 누르면 모의 회원가입을 완료합니다. 개인정보 입력 없이 가입 전환을 실습할 수 있어요.</p><div class="dialog-footer"><button class="primary" data-signup>모의 회원가입 완료</button></div>';
  drawPanel('모의 회원가입',body);
}

document.addEventListener('click', event => {
  const link = event.target.closest('a[data-select]');
  if (link) {
    const product = byId.get(link.dataset.select);
    if (product) track('select_item',{ecommerce:{...listInfo(),items:[item(product,1,Number(link.dataset.index))]}});
    return;
  }
  const button = event.target.closest('button');
  if (!button || button.disabled) return;
  const action = button.dataset;
  if (action.nav || action.category) {
    const next = action.nav || action.category;
    if (action.nav || next !== state.category) {
      state.category = next;
      state.sub = 'all';
      if (action.nav) {
        state.audience = 'all';
        state.search = $('search').value = '';
        state.sort = $('sort').value = 'featured';
        clearTimeout(searchTimer);
      }
      renderProducts();
    }
    if (action.nav) $('shop-title').focus();
  } else if (action.sub || action.audience) {
    const key = action.sub ? 'sub' : 'audience';
    if (state[key] === action[key]) return;
    state[key] = action[key];
    renderProducts();
  } else if (action.add) {
    if (changeCart(action.add,1)) {
      if (panel.open) openCart(); else toast('장바구니에 담았어요.');
    } else if (panel.open) openCart(); else toast('상품은 최대 99개까지 담을 수 있어요.');
  } else if (button.id === 'cart' || 'cart' in action) {
    openCart();
  } else if (action.plus || action.minus) {
    const id = action.plus || action.minus;
    const type = action.plus ? 'plus' : 'minus';
    if (changeCart(id, action.plus ? 1 : -1)) openCart(false,`[data-${type}="${id}"]`);
  } else if (button.id === 'member') {
    openMember();
  } else if ('signup' in action && !member) {
    member = true;
    saveSession();
    track('sign_up',{method:'demo'});
    openMember();
  } else if ('resetMember' in action) {
    member = false;
    saveSession();
    openMember();
  } else if ('checkout' in action && cart.size) {
    checkout = cartData();
    track('begin_checkout',{ecommerce:checkout});
    drawPanel('모의 주문 확인',`<p class="dialog-copy">합계 ${won(checkout.value)} · 실제 결제 수단이나 배송지 입력 없이 완료할 수 있어요.</p><div class="dialog-footer"><button class="primary" data-purchase>모의 구매 완료</button><button class="secondary" data-cart>장바구니로 돌아가기</button></div>`);
  } else if ('purchase' in action && checkout) {
    const order = checkout;
    checkout = null;
    const transactionId = `AIM-DEMO-${globalThis.crypto?.randomUUID?.() || `${Date.now()}-${Math.random().toString(36).slice(2)}`}`;
    cart.clear();
    saveSession();
    track('purchase',{ecommerce:{transaction_id:transactionId,...order},is_demo:true});
    drawPanel('모의 구매 완료',`<p class="dialog-copy">실습용 주문이 완료됐어요.</p><p class="sum">모의 주문 합계 ${won(order.value)}</p><p class="muted" style="overflow-wrap:anywhere">실습 주문번호 ${transactionId}</p><div class="dialog-footer"><button class="secondary" data-close>쇼핑 계속하기</button></div>`);
  } else if ('close' in action) {
    panel.close();
  }
});

panel.addEventListener('close', () => { checkout = null; });
if (grid) {
  $('search').addEventListener('input', event => {
    clearTimeout(searchTimer);
    searchTimer = setTimeout(() => {
      const query = event.target.value.trim();
      if (query === state.search) return;
      state.search = query;
      renderProducts();
    }, 220);
  });
  $('sort').addEventListener('change', event => {
    state.sort = event.target.value;
    renderProducts();
  });
  renderProducts();
} else {
  const product = byId.get(document.body.dataset.product);
  if (product) track('view_item',{ecommerce:{currency:'KRW',value:product.price,items:[item(product)]}});
}

restoreCart();
window.addEventListener('pageshow', event => {
  if (event.persisted && storage) {
    restoreCart();
    if (panel.open) panel.close();
  }
});
