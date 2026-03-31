if ("serviceWorker" in navigator) {
	window.addEventListener("load", () => {
		navigator.serviceWorker.register("./sw.js").catch(error => {
			console.error("Service worker registration failed:", error);
		});
	});
}

let deferredInstallPrompt = null;

const installButton = document.getElementById("install-pwa");
const installStatus = document.getElementById("install-status");
const productsGrid = document.getElementById("products-grid");
const productsStatus = document.getElementById("products-status");
const isStandalone =
	window.matchMedia("(display-mode: standalone)").matches || window.navigator.standalone === true;
const productPriceFormatter = new Intl.NumberFormat("fa-AF");
const PRODUCTS_API_URL = "https://dummyjson.com/products?limit=6";
const PRODUCTS_FALLBACK_URL = "./products.json";

function updateInstallUi({ disabled, hidden = false, message }) {
	if (!installButton || !installStatus) {
		return;
	}

	installButton.disabled = disabled;
	installButton.hidden = hidden;
	installStatus.textContent = message;
}

function escapeHtml(value) {
	return String(value).replace(/[&<>"']/g, character => {
		const entities = {
			"&": "&amp;",
			"<": "&lt;",
			">": "&gt;",
			"\"": "&quot;",
			"'": "&#39;",
		};

		return entities[character];
	});
}

function formatProductPrice(price, currency) {
	return `${productPriceFormatter.format(price)} ${currency}`;
}

function toTitleCase(value) {
	return String(value)
		.split(/[\s-]+/)
		.filter(Boolean)
		.map(part => part.charAt(0).toUpperCase() + part.slice(1))
		.join(" ");
}

function mapPlaceholderProduct(product) {
	const features = [
		product.brand ? `برند: ${product.brand}` : null,
		product.shippingInformation ? `ارسال: ${product.shippingInformation}` : null,
		product.warrantyInformation ? `گارانتی: ${product.warrantyInformation}` : null,
		product.returnPolicy ? `مرجوعی: ${product.returnPolicy}` : null,
	]
		.filter(Boolean)
		.slice(0, 3);

	return {
		category: toTitleCase(product.category || "Product"),
		name: product.title || "Unnamed Product",
		price: product.price ?? 0,
		currency: "USD",
		rating: product.rating ?? "-",
		sku: product.sku || `SKU-${product.id}`,
		description: product.description || "No description available.",
		availability: product.availabilityStatus || "Availability unknown",
		delivery: product.shippingInformation || "Shipping details unavailable",
		features,
	};
}

function setProductsFallback(message, statusMessage) {
	if (!productsGrid || !productsStatus) {
		return;
	}

	productsGrid.innerHTML = `
		<article class="product-card product-card-placeholder product-empty">
			<p class="product-badge">محصولات</p>
			<h3>نمایش اطلاعات محصول ممکن نشد</h3>
			<p>${escapeHtml(message)}</p>
		</article>
	`;
	productsStatus.textContent = statusMessage;
}

function renderProductCard(product) {
	const features = Array.isArray(product.features)
		? product.features
				.map(feature => `<li>${escapeHtml(feature)}</li>`)
				.join("")
		: "";
	const rating = typeof product.rating === "number" ? product.rating.toFixed(1) : product.rating;

	return `
		<article class="product-card">
			<div class="product-card-header">
				<div>
					<p class="product-badge">${escapeHtml(product.category)}</p>
					<h3>${escapeHtml(product.name)}</h3>
				</div>
				<div>
					<div class="product-price">${formatProductPrice(product.price, product.currency)}</div>
					<span class="product-rating">★ ${escapeHtml(rating)}</span>
				</div>
			</div>
			<p class="product-meta">کد محصول: ${escapeHtml(product.sku)}</p>
			<p class="product-description">${escapeHtml(product.description)}</p>
			<ul class="product-feature-list">${features}</ul>
			<div class="product-footer">
				<span class="product-stock">${escapeHtml(product.availability)}</span>
				<span>تحویل: ${escapeHtml(product.delivery)}</span>
			</div>
		</article>
	`;
}

async function getProductCatalog() {
	try {
		const response = await fetch(PRODUCTS_API_URL);

		if (!response.ok) {
			throw new Error(`Placeholder API failed with status ${response.status}`);
		}

		const payload = await response.json();
		const products = Array.isArray(payload.products) ? payload.products.map(mapPlaceholderProduct) : [];

		return {
			products,
			sourceLabel: "منبع: DummyJSON Placeholder API",
		};
	} catch (apiError) {
		console.warn("Placeholder API unavailable, falling back to local catalog.", apiError);

		const fallbackResponse = await fetch(PRODUCTS_FALLBACK_URL);

		if (!fallbackResponse.ok) {
			throw new Error(`Fallback catalog failed with status ${fallbackResponse.status}`);
		}

		const fallbackCatalog = await fallbackResponse.json();
		const products = Array.isArray(fallbackCatalog.products) ? fallbackCatalog.products : [];

		return {
			products,
			sourceLabel: "منبع: فایل پشتیبان محلی",
			updatedAt: fallbackCatalog.updatedAt,
		};
	}
}

async function loadProducts() {
	if (!productsGrid || !productsStatus) {
		return;
	}

	try {
		const catalog = await getProductCatalog();
		const products = Array.isArray(catalog.products) ? catalog.products : [];

		if (!products.length) {
			setProductsFallback(
				"هنوز محصولی در منبع داده تعریف نشده است.",
				"فعلاً محصولی برای نمایش وجود ندارد."
			);
			return;
		}

		productsGrid.innerHTML = products.map(renderProductCard).join("");
		productsStatus.textContent = catalog.updatedAt
			? `${products.length} محصول بارگذاری شد. ${catalog.sourceLabel}. آخرین به‌روزرسانی: ${catalog.updatedAt}`
			: `${products.length} محصول بارگذاری شد. ${catalog.sourceLabel}.`;
	} catch (error) {
		console.error("Product feed loading failed:", error);
		setProductsFallback(
			"بارگذاری داده محصولات انجام نشد. اتصال API و نسخه پشتیبان هر دو ناموفق بودند.",
			"اتصال به منبع داده محصولات برقرار نشد."
		);
	}
}

if (installButton && installStatus) {
	if (isStandalone) {
		updateInstallUi({
			disabled: true,
			hidden: true,
			message: "این برنامه قبلاً روی دستگاه شما نصب شده است.",
		});
	} else {
		updateInstallUi({
			disabled: false,
			message: "برای نصب، روی دکمه بزنید. در مرورگرهای پشتیبانی‌شده پنجره نصب نمایش داده می‌شود.",
		});
	}

	window.addEventListener("beforeinstallprompt", event => {
		event.preventDefault();
		deferredInstallPrompt = event;
		updateInstallUi({
			disabled: false,
			message: "همه‌چیز آماده است. می‌توانید برنامه را نصب کنید.",
		});
	});

	window.addEventListener("appinstalled", () => {
		deferredInstallPrompt = null;
		updateInstallUi({
			disabled: true,
			hidden: true,
			message: "نصب کامل شد. حالا می‌توانید برنامه را از صفحه اصلی یا منوی اپ‌ها باز کنید.",
		});
	});

	installButton.addEventListener("click", async () => {
		if (!deferredInstallPrompt) {
			const isiOS = /iphone|ipad|ipod/i.test(window.navigator.userAgent);
			const fallbackMessage = isiOS
				? "در iPhone یا iPad از منوی Share گزینه Add to Home Screen را بزنید."
				: "نصب هنوز در دسترس نیست. سایت را روی HTTPS یا localhost در Chrome یا Edge باز کنید.";

			updateInstallUi({
				disabled: false,
				message: fallbackMessage,
			});
			return;
		}

		installButton.disabled = true;
		await deferredInstallPrompt.prompt();
		const { outcome } = await deferredInstallPrompt.userChoice;

		if (outcome === "accepted") {
			updateInstallUi({
				disabled: true,
				message: "در حال نهایی‌کردن نصب...",
			});
		} else {
			updateInstallUi({
				disabled: false,
				message: "نصب لغو شد. هر زمان خواستید دوباره امتحان کنید.",
			});
		}

		deferredInstallPrompt = null;
	});
}

loadProducts();
