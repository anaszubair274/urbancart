(function () {
	'use strict';

	const cfg = window.UrbanCart || {};
	const fmt = (n) => (cfg.currency || 'Rs. ') + Number(Math.round(n || 0)).toLocaleString('en-PK');
	const imgFor = (key) => {
		const map = cfg.imageMap || {};
		const file = map[key] || 'lookbook-rack.jpg';
		return (cfg.themeImgBase || '') + file;
	};

	const api = async (action, data = {}) => {
		const body = new URLSearchParams({ action, nonce: cfg.nonce || '', ...data });
		const res = await fetch(cfg.ajaxUrl, {
			method: 'POST',
			headers: { 'Content-Type': 'application/x-www-form-urlencoded; charset=UTF-8' },
			credentials: 'same-origin',
			body: body.toString(),
		});
		return res.json();
	};

	// Toast
	const toastEl = document.getElementById('ucToast');
	let toastTimer;
	const toast = (msg) => {
		if (!toastEl) return;
		toastEl.textContent = msg;
		toastEl.classList.add('is-show');
		clearTimeout(toastTimer);
		toastTimer = setTimeout(() => toastEl.classList.remove('is-show'), 2800);
	};

	// Sticky header shadow
	const header = document.getElementById('ucHeader');
	if (header) {
		window.addEventListener('scroll', () => {
			header.classList.toggle('is-scrolled', window.scrollY > 18);
		}, { passive: true });
	}

	// Mobile menu toggle
	const mobileBtn = document.getElementById('ucMobileToggle');
	const nav = document.getElementById('ucNav');
	if (mobileBtn && nav) {
		mobileBtn.addEventListener('click', () => {
			nav.classList.toggle('is-open');
			document.body.classList.toggle('uc-no-scroll', nav.classList.contains('is-open'));
		});
	}

	// Cart Drawer
	const overlay = document.getElementById('ucOverlay');
	const drawer = document.getElementById('ucCartDrawer');
	const drawerBody = document.getElementById('ucDrawerBody');
	const drawerFoot = document.getElementById('ucDrawerFoot');
	const shipBar = document.getElementById('ucDrawerShipBar');

	const updateBadges = (cart) => {
		document.querySelectorAll('[data-cart-count]').forEach((el) => {
			const cnt = Number(cart?.item_count || 0);
			el.textContent = cnt;
			el.classList.toggle('is-zero', cnt === 0);
		});
	};

	const renderDrawer = (cart) => {
		cfg.cart = cart;
		updateBadges(cart);
		if (!drawerBody || !drawerFoot || !shipBar) return;

		if (cart.free_ship_remaining > 0) {
			shipBar.innerHTML = `Add <strong>${fmt(cart.free_ship_remaining)}</strong> more for <strong>FREE Shipping</strong><div class="uc-ship-track"><div class="uc-ship-fill" style="width:${cart.free_ship_progress}%"></div></div>`;
		} else if (cart.item_count > 0) {
			shipBar.innerHTML = `<strong>Unlocked!</strong> Your order qualifies for <strong>FREE Standard Shipping</strong><div class="uc-ship-track"><div class="uc-ship-fill" style="width:100%"></div></div>`;
		} else {
			shipBar.innerHTML = `Free shipping across Pakistan on orders over <strong>${fmt(cart.free_ship_threshold || 4999)}</strong>`;
		}

		if (!cart.items || cart.items.length === 0) {
			drawerBody.innerHTML = `<div class="uc-empty"><h4>Your bag is empty</h4><p>Explore our 5 clothing collections and find your next favorite piece.</p><a href="${cfg.shopUrl}" class="uc-btn uc-btn--primary uc-btn--sm" style="margin-top:12px;">Shop Collection</a></div>`;
			drawerFoot.innerHTML = '';
			return;
		}

		drawerBody.innerHTML = cart.items.map((it) => `
			<div class="uc-drawer-item" data-key="${it.key}">
				<a href="${it.url}"><img src="${imgFor(it.image_key)}" alt="${it.title.replace(/"/g, '&quot;')}"></a>
				<div>
					<a href="${it.url}" class="uc-drawer-item__title">${it.title}</a>
					<div class="uc-drawer-item__meta">
						<span class="uc-drawer-item__dot" style="background:${it.color_hex}"></span>
						<span>${it.color}</span> · <span>Size ${it.size}</span>
					</div>
					<div class="uc-drawer-item__row">
						<div class="uc-qty">
							<button type="button" data-cart-dec="${it.key}" data-qty="${it.qty - 1}" aria-label="Decrease quantity">−</button>
							<span>${it.qty}</span>
							<button type="button" data-cart-inc="${it.key}" data-qty="${it.qty + 1}" aria-label="Increase quantity">+</button>
						</div>
						<strong>${fmt(it.line_total)}</strong>
					</div>
					<button type="button" class="uc-remove-link" data-cart-remove="${it.key}">Remove</button>
				</div>
			</div>
		`).join('');

		drawerFoot.innerHTML = `
			<div class="uc-drawer__totals"><span>Subtotal</span><span>${fmt(cart.subtotal)}</span></div>
			${cart.discount > 0 ? `<div class="uc-drawer__totals" style="color:#1F3A34;font-size:13.5px;"><span>Discount (${cart.coupon_code})</span><span>−${fmt(cart.discount)}</span></div>` : ''}
			<div class="uc-drawer__note">JazzCash, EasyPaisa, Bank Transfer, Card &amp; COD accepted at checkout.</div>
			<div style="display:grid;gap:8px;">
				<a href="${cfg.checkoutUrl}" class="uc-btn uc-btn--primary uc-btn--block">Proceed to Checkout · ${fmt(cart.total)}</a>
				<a href="${cfg.cartUrl}" class="uc-btn uc-btn--outline uc-btn--sm uc-btn--block">View Full Bag &amp; Apply Coupon</a>
			</div>
		`;
	};

	const openDrawer = () => {
		if (!drawer || !overlay) return;
		renderDrawer(cfg.cart || { items: [], item_count: 0 });
		drawer.classList.add('is-open');
		overlay.classList.add('is-open');
		drawer.setAttribute('aria-hidden', 'false');
		document.body.classList.add('uc-no-scroll');
	};
	const closeDrawer = () => {
		if (!drawer || !overlay) return;
		drawer.classList.remove('is-open');
		overlay.classList.remove('is-open');
		drawer.setAttribute('aria-hidden', 'true');
		document.body.classList.remove('uc-no-scroll');
	};

	document.getElementById('ucCartOpen')?.addEventListener('click', openDrawer);
	document.getElementById('ucCartClose')?.addEventListener('click', closeDrawer);
	overlay?.addEventListener('click', closeDrawer);
	document.addEventListener('keydown', (e) => { if (e.key === 'Escape') { closeDrawer(); closeSearch(); } });

	// Add to Cart delegation
	document.addEventListener('click', async (e) => {
		const addBtn = e.target.closest('[data-add-to-cart]');
		if (addBtn) {
			e.preventDefault();
			const origText = addBtn.innerHTML;
			addBtn.disabled = true;
			addBtn.textContent = 'Adding...';
			try {
				const res = await api('uc_add_to_cart', {
					product_id: addBtn.dataset.addToCart,
					qty: addBtn.dataset.qty || 1,
					size: addBtn.dataset.size || '',
					color: addBtn.dataset.color || '',
					color_hex: addBtn.dataset.colorHex || '',
				});
				if (res.success) {
					renderDrawer(res.data);
					toast(`Added "${res.data.added_title}" to bag`);
					if (addBtn.dataset.buyNow === '1') {
						window.location.href = cfg.checkoutUrl;
						return;
					}
					openDrawer();
				} else {
					toast(res.data?.message || 'Could not add item.');
				}
			} catch (err) {
				toast('Network error. Please try again.');
			} finally {
				addBtn.disabled = false;
				addBtn.innerHTML = origText;
			}
			return;
		}

		// Drawer quantity / remove
		const qtyBtn = e.target.closest('[data-cart-dec],[data-cart-inc]');
		if (qtyBtn) {
			const key = qtyBtn.dataset.cartDec || qtyBtn.dataset.cartInc;
			const qty = Number(qtyBtn.dataset.qty);
			const res = await api('uc_update_cart_item', { key, qty });
			if (res.success) {
				renderDrawer(res.data);
				if (document.getElementById('ucCartPage')) window.location.reload();
			}
			return;
		}
		const remBtn = e.target.closest('[data-cart-remove]');
		if (remBtn) {
			const res = await api('uc_remove_cart_item', { key: remBtn.dataset.cartRemove });
			if (res.success) {
				renderDrawer(res.data);
				toast('Item removed from bag');
				if (document.getElementById('ucCartPage')) window.location.reload();
			}
			return;
		}

		// Wishlist toggle
		const wishBtn = e.target.closest('[data-wishlist-toggle]');
		if (wishBtn) {
			e.preventDefault();
			const res = await api('uc_toggle_wishlist', { product_id: wishBtn.dataset.wishlistToggle });
			if (res.success) {
				wishBtn.classList.toggle('is-active', res.data.added);
				const svg = wishBtn.querySelector('svg');
				if (svg) svg.setAttribute('fill', res.data.added ? 'currentColor' : 'none');
				document.querySelectorAll('[data-wish-count]').forEach((el) => {
					el.textContent = res.data.count;
					el.classList.toggle('is-zero', res.data.count === 0);
				});
				toast(res.data.added ? 'Saved to your wishlist' : 'Removed from wishlist');
			}
			return;
		}

		// Copy to clipboard buttons (IBAN / JazzCash / Promo)
		const copyBtn = e.target.closest('[data-copy]');
		if (copyBtn) {
			navigator.clipboard?.writeText(copyBtn.dataset.copy).then(() => {
				toast('Copied: ' + copyBtn.dataset.copy);
			});
		}
	});

	// Search Overlay
	const searchBar = document.getElementById('ucSearchBar');
	const searchInput = document.getElementById('ucSearchInput');
	const searchResults = document.getElementById('ucSearchResults');
	const closeSearch = () => searchBar?.classList.remove('is-open');
	document.getElementById('ucSearchOpen')?.addEventListener('click', () => {
		searchBar?.classList.add('is-open');
		setTimeout(() => searchInput?.focus(), 180);
	});
	document.getElementById('ucSearchClose')?.addEventListener('click', closeSearch);

	let sTimer;
	searchInput?.addEventListener('input', () => {
		clearTimeout(sTimer);
		const q = searchInput.value.trim();
		if (q.length < 2) {
			if (searchResults) searchResults.innerHTML = '';
			return;
		}
		sTimer = setTimeout(async () => {
			const res = await api('uc_live_search', { query: q });
			if (!searchResults) return;
			if (!res.success || !res.data.results.length) {
				searchResults.innerHTML = `<p style="color:#76726A;font-size:13.5px;margin:0;">No clothing matched "${q}". Try searching "hoodie", "kurta", "blazer", or "chino".</p>`;
				return;
			}
			searchResults.innerHTML = res.data.results.map((r) => `
				<a href="${r.url}" class="uc-sr-item">
					<img src="${imgFor(r.image_key)}" alt="${r.title}">
					<div>
						<div class="uc-sr-item__title">${r.title}</div>
						<div class="uc-sr-item__meta">${r.cat_name} · <strong>${r.price}</strong></div>
					</div>
				</a>
			`).join('');
		}, 240);
	});

	// Homepage Category Filter Tabs
	const tabWrap = document.querySelector('[data-filter-tabs]');
	if (tabWrap) {
		const grid = document.querySelector('[data-filter-grid]');
		tabWrap.querySelectorAll('.uc-tab').forEach((btn) => {
			btn.addEventListener('click', () => {
				const target = btn.dataset.filter;
				tabWrap.querySelectorAll('.uc-tab').forEach((b) => b.classList.remove('is-active'));
				btn.classList.add('is-active');
				grid?.querySelectorAll('.uc-card').forEach((card) => {
					const show = target === 'all' || card.dataset.category === target;
					card.classList.toggle('is-hidden', !show);
				});
			});
		});
	}

	// Single Product Variant Selector
	const pdp = document.getElementById('ucPDP');
	if (pdp) {
		const addBtn = document.getElementById('ucPDPAdd');
		const buyBtn = document.getElementById('ucPDPBuy');
		const qtyVal = document.getElementById('ucPDPQtyVal');
		const sizeLabel = document.getElementById('ucSizeLabel');
		const colorLabel = document.getElementById('ucColorLabel');

		pdp.querySelectorAll('.uc-size-btn').forEach((b) => {
			b.addEventListener('click', () => {
				pdp.querySelectorAll('.uc-size-btn').forEach((x) => x.classList.remove('is-active'));
				b.classList.add('is-active');
				if (sizeLabel) sizeLabel.textContent = b.dataset.size;
				if (addBtn) addBtn.dataset.size = b.dataset.size;
				if (buyBtn) buyBtn.dataset.size = b.dataset.size;
			});
		});
		pdp.querySelectorAll('.uc-color-btn').forEach((b) => {
			b.addEventListener('click', () => {
				pdp.querySelectorAll('.uc-color-btn').forEach((x) => x.classList.remove('is-active'));
				b.classList.add('is-active');
				if (colorLabel) colorLabel.textContent = b.dataset.color;
				if (addBtn) { addBtn.dataset.color = b.dataset.color; addBtn.dataset.colorHex = b.dataset.colorHex; }
				if (buyBtn) { buyBtn.dataset.color = b.dataset.color; buyBtn.dataset.colorHex = b.dataset.colorHex; }
			});
		});
		document.getElementById('ucPDPInc')?.addEventListener('click', () => {
			const v = Math.min(20, Number(qtyVal.textContent) + 1);
			qtyVal.textContent = v;
			if (addBtn) addBtn.dataset.qty = v;
			if (buyBtn) buyBtn.dataset.qty = v;
		});
		document.getElementById('ucPDPDec')?.addEventListener('click', () => {
			const v = Math.max(1, Number(qtyVal.textContent) - 1);
			qtyVal.textContent = v;
			if (addBtn) addBtn.dataset.qty = v;
			if (buyBtn) buyBtn.dataset.qty = v;
		});
	}

	// Coupon Form (Cart / Checkout)
	document.getElementById('ucCouponForm')?.addEventListener('submit', async (e) => {
		e.preventDefault();
		const code = e.target.code.value.trim();
		const msg = document.getElementById('ucCouponMsg');
		const res = await api('uc_apply_coupon', { code });
		if (res.success) {
			if (msg) { msg.className = 'uc-form-msg is-ok'; msg.textContent = res.data.message; }
			setTimeout(() => window.location.reload(), 550);
		} else {
			if (msg) { msg.className = 'uc-form-msg is-err'; msg.textContent = res.data?.message || 'Invalid code.'; }
		}
	});
	document.getElementById('ucRemoveCoupon')?.addEventListener('click', async () => {
		await api('uc_remove_coupon');
		window.location.reload();
	});

	// Checkout Payment Switcher & Submit
	const checkoutForm = document.getElementById('ucCheckoutForm');
	if (checkoutForm) {
		const pmCards = checkoutForm.querySelectorAll('.uc-pm-card');
		const updatePMTotals = async (method) => {
			const res = await api('uc_get_cart', { payment_method: method });
			if (res.success) {
				const codRow = document.getElementById('ucCodFeeRow');
				const codVal = document.getElementById('ucCodFeeVal');
				const totalEl = document.getElementById('ucCheckoutTotal');
				const btnEl = document.getElementById('ucPlaceOrderBtn');
				if (codRow && codVal) {
					codRow.style.display = res.data.cod_fee > 0 ? 'flex' : 'none';
					codVal.textContent = fmt(res.data.cod_fee);
				}
				if (totalEl) totalEl.textContent = fmt(res.data.total);
				if (btnEl) btnEl.textContent = `Place Order · ${fmt(res.data.total)}`;
			}
		};
		pmCards.forEach((card) => {
			const radio = card.querySelector('input[type="radio"]');
			card.querySelector('.uc-pm-head')?.addEventListener('click', () => {
				radio.checked = true;
				pmCards.forEach((c) => c.classList.remove('is-selected'));
				card.classList.add('is-selected');
				updatePMTotals(radio.value);
			});
		});

		// Auto-format card number
		const cardNum = document.getElementById('ucCardNumber');
		cardNum?.addEventListener('input', () => {
			const d = cardNum.value.replace(/\D/g, '').slice(0, 16);
			cardNum.value = d.replace(/(\d{4})(?=\d)/g, '$1 ');
		});

		checkoutForm.addEventListener('submit', async (e) => {
			e.preventDefault();
			const btn = document.getElementById('ucPlaceOrderBtn');
			const errBox = document.getElementById('ucCheckoutErr');
			const orig = btn.textContent;
			btn.disabled = true;
			btn.textContent = 'Processing order...';
			if (errBox) errBox.textContent = '';

			const fd = new FormData(checkoutForm);
			const payload = {};
			fd.forEach((v, k) => { payload[k] = v; });

			try {
				const res = await api('uc_place_order', payload);
				if (res.success) {
					window.location.href = res.data.redirect;
				} else {
					if (errBox) errBox.textContent = res.data?.message || 'Please check your order details.';
					btn.disabled = false;
					btn.textContent = orig;
				}
			} catch (err) {
				if (errBox) errBox.textContent = 'Connection error. Please try again.';
				btn.disabled = false;
				btn.textContent = orig;
			}
		});
	}

	// Newsletter Subscribe
	document.getElementById('ucNewsletterForm')?.addEventListener('submit', async (e) => {
		e.preventDefault();
		const msg = document.getElementById('ucNewsletterMsg');
		const email = e.target.email.value.trim();
		const res = await api('uc_newsletter_subscribe', { email });
		if (msg) {
			msg.className = 'uc-form-msg ' + (res.success ? 'is-ok' : 'is-err');
			msg.textContent = res.data?.message || 'Done!';
		}
		if (res.success) e.target.reset();
	});

	// Contact Form
	document.getElementById('ucContactForm')?.addEventListener('submit', async (e) => {
		e.preventDefault();
		const msg = document.getElementById('ucContactMsg');
		const fd = new FormData(e.target);
		const payload = {};
		fd.forEach((v, k) => { payload[k] = v; });
		const res = await api('uc_submit_contact', payload);
		if (msg) {
			msg.className = 'uc-form-msg ' + (res.success ? 'is-ok' : 'is-err');
			msg.textContent = res.data?.message || '';
		}
		if (res.success) e.target.reset();
	});

	// Track Order Form
	document.getElementById('ucTrackForm')?.addEventListener('submit', async (e) => {
		e.preventDefault();
		const box = document.getElementById('ucTrackResult');
		const res = await api('uc_track_order', {
			order_no: e.target.order_no.value.trim(),
			contact: e.target.contact.value.trim(),
		});
		if (!box) return;
		if (!res.success) {
			box.innerHTML = `<div class="uc-panel" style="border-color:#F0C7C2;background:#FEF5F4;color:#991B1B;">${res.data?.message || 'Order not found.'}</div>`;
			return;
		}
		const d = res.data;
		const stages = ['pending_payment', 'processing', 'packed', 'shipped', 'delivered'];
		const labels = ['Order Placed', 'Confirmed', 'Packed', 'Shipped', 'Delivered'];
		const idx = Math.max(0, stages.indexOf(d.status));
		box.innerHTML = `
			<div class="uc-panel">
				<div style="display:flex;justify-content:space-between;align-items:center;flex-wrap:wrap;gap:12px;">
					<div>
						<div class="uc-sec-kicker" style="margin-bottom:4px;">Order Tracking</div>
						<h2 style="margin:0;">${d.order_no}</h2>
						<div style="font-size:13px;color:#76726A;">Placed ${d.date} · Shipping to ${d.city}</div>
					</div>
					<span style="padding:7px 14px;border-radius:99px;font-weight:700;font-size:13px;color:${d.status_color};background:${d.status_bg};">${d.status_label}</span>
				</div>
				<div class="uc-timeline">
					${labels.map((l, i) => `<div class="uc-step ${i < idx ? 'is-done' : (i === idx ? 'is-current' : '')}">${l}</div>`).join('')}
				</div>
				<div style="font-size:13.5px;border-top:1px solid #E5E1D9;padding-top:16px;">
					<strong>Payment:</strong> ${d.payment_method} (Ref: <code>${d.payment_ref}</code>)<br>
					<strong>Total:</strong> ${fmt(d.total)}
				</div>
			</div>
		`;
	});
})();
