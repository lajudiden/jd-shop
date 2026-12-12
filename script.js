
// ===================================
// JD SHOP - MAIN JAVASCRIPT
// ===================================

const SUPABASE_URL = "https://jjsraqskinhclpnwjewn.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_B_hmDM558ksfncXf2ZomfA_2dSMzHbb";
const WHATSAPP_NUMBER = "2349164389430";

const { createClient } = supabase;
const client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

let cart = [];
let products = [];

// CHRISTMAS EFFECTS
const christmasStyle = document.createElement("style");
christmasStyle.textContent = `
.christmas-banner {
    background: linear-gradient(90deg, #9e1010, #e0b8b8, #9e1010);
    color: white;
    text-align: center;
    padding: 13px;
    font-weight: bold;
    letter-spacing: 2px;
}
.snowflake {
    position: fixed;
    top: -25px;
    z-index: 9999;
    pointer-events: none;
    animation: snowFall linear forwards;
}
@keyframes snowFall {
    to {
        transform: translateY(110vh) rotate(360deg);
        opacity: .2;
    }
}
.product-card-media {
    width: 100%;
    max-height: 280px;
    object-fit: cover;
    border-radius: 10px;
    margin-bottom: 12px;
}
.product-card-video {
    width: 100%;
    max-height: 280px;
    border-radius: 10px;
    margin-bottom: 12px;
    background: #111;
}
#modal-image, #modal-video {
    width: 100%;
    max-height: 420px;
    object-fit: contain;
    border-radius: 10px;
    margin-bottom: 15px;
    background: #111;
}
`;
document.head.appendChild(christmasStyle);

const banner = document.createElement("div");
banner.className = "christmas-banner";
banner.textContent = "🎄 MERRY CHRISTMAS FROM JD SHOP 🎅 ❄";
document.body.prepend(banner);

function makeSnow() {
    const snow = document.createElement("div");
    snow.className = "snowflake";
    snow.textContent = ["❄", "❅", "❆", "●"][Math.floor(Math.random() * 4)];
    snow.style.left = Math.random() * 100 + "vw";
    snow.style.color = Math.random() > 0.5 ? "#fff" : "#e32636";
    snow.style.fontSize = (12 + Math.random() * 15) + "px";
    snow.style.animationDuration = (5 + Math.random() * 6) + "s";
    document.body.appendChild(snow);
    setTimeout(() => snow.remove(), 12000);
}
setInterval(makeSnow, 350);

// MOBILE NAVIGATION
function setupMobileMenu() {
    const header = document.querySelector("header");
    const toggle = document.querySelector(".nav-toggle");
    const nav = document.getElementById("site-nav");

    if (!header || !toggle || !nav) return;

    function setOpen(open) {
        header.classList.toggle("nav-open", open);
        toggle.setAttribute("aria-expanded", String(open));
        toggle.setAttribute("aria-label", open ? "Close menu" : "Open menu");
    }

    toggle.addEventListener("click", () => {
        setOpen(!header.classList.contains("nav-open"));
    });

    nav.querySelectorAll("a").forEach(link => {
        link.addEventListener("click", () => setOpen(false));
    });

    document.addEventListener("keydown", event => {
        if (event.key === "Escape") setOpen(false);
    });

    document.addEventListener("click", event => {
        if (!header.contains(event.target)) setOpen(false);
    });

    window.addEventListener("resize", () => {
        if (window.innerWidth > 768) setOpen(false);
    });
}

// LOAD PRODUCTS
async function loadProducts() {
    const container = document.getElementById("products");
    container.textContent = "Loading products...";

    const { data, error } = await client
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        container.textContent = "Could not load products.";
        console.error(error);
        return;
    }

    products = data || [];
    renderProducts(products);
    populateReviewProducts();
}

// DISPLAY PRODUCTS
function renderProducts(list) {
    const container = document.getElementById("products");
    container.replaceChildren();

    if (!list.length) {
        container.textContent = "No products found.";
        return;
    }

    list.forEach(product => {
        const card = document.createElement("div");
        card.className = "product";

        // PRODUCT IMAGE
        if (product.image_url) {
            const image = document.createElement("img");
            image.src = product.image_url;
            image.alt = product.name;
            image.loading = "lazy";
            image.className = "product-card-media";
            image.onclick = () => showProductDetails(product);
            card.appendChild(image);
        }

        // PRODUCT VIDEO
        if (product.video_url) {
            const video = document.createElement("video");
            video.src = product.video_url;
            video.controls = true;
            video.playsInline = true;
            video.preload = "metadata";
            video.className = "product-card-video";
            card.appendChild(video);
        }

        const title = document.createElement("h3");
        title.textContent = product.name;

        const description = document.createElement("p");
        description.textContent = product.description || "";

        const price = document.createElement("p");
        price.textContent = "₦" + Number(product.price).toLocaleString();

        const detailsButton = document.createElement("button");
        detailsButton.textContent = "View Details";
        detailsButton.onclick = () => showProductDetails(product);

        const cartButton = document.createElement("button");
        cartButton.textContent = "Add to Cart";
        cartButton.onclick = () => addToCart(product);

        card.append(title, description, price, detailsButton, cartButton);
        container.appendChild(card);
    });
}

// PRODUCT DETAILS POPUP
function showProductDetails(product) {
    const modal = document.getElementById("product-modal");
    const image = document.getElementById("modal-image");
    const video = document.getElementById("modal-video");

    image.pause?.();
    video.pause();

    image.hidden = !product.image_url;
    image.src = product.image_url || "";
    image.alt = product.name;

    video.hidden = !product.video_url;
    video.src = product.video_url || "";

    document.getElementById("modal-name").textContent = product.name;
    document.getElementById("modal-description").textContent =
        product.description || "No description available.";
    document.getElementById("modal-price").textContent =
        "₦" + Number(product.price).toLocaleString();

    document.getElementById("modal-add-cart").onclick = () => {
        addToCart(product);
    };

    modal.hidden = false;
}

function closeProductDetails() {
    const modal = document.getElementById("product-modal");
    const video = document.getElementById("modal-video");

    video.pause();
    video.removeAttribute("src");
    video.load();

    modal.hidden = true;
}

document.getElementById("close-product-modal")
    .addEventListener("click", closeProductDetails);

document.getElementById("product-modal")
    .addEventListener("click", event => {
        if (event.target.id === "product-modal") {
            closeProductDetails();
        }
    });

document.addEventListener("keydown", event => {
    if (event.key === "Escape") closeProductDetails();
});

// PRODUCT SEARCH
document.getElementById("product-search")
    .addEventListener("input", event => {
        const search = event.target.value.toLowerCase().trim();

        const filtered = products.filter(product =>
            (product.name || "").toLowerCase().includes(search) ||
            (product.description || "").toLowerCase().includes(search)
        );

        renderProducts(filtered);
    });

// ADD TO CART
function addToCart(product) {
    const existing = cart.find(item => item.id === product.id);

    if (existing) {
        existing.quantity++;
    } else {
        cart.push({
            id: product.id,
            name: product.name,
            price: Number(product.price),
            image_url: product.image_url,
            quantity: 1
        });
    }

    updateCart();
    alert(product.name + " added to cart!");
}

// SHOW CART
function showCart() {
    const section = document.getElementById("cart-section");
    section.hidden = !section.hidden;
    updateCart();

    if (!section.hidden) {
        section.scrollIntoView({ behavior: "smooth" });
    }
}

// UPDATE CART
function updateCart() {
    const items = document.getElementById("cart-items");
    items.replaceChildren();

    let total = 0;
    let count = 0;

    cart.forEach((item, index) => {
        total += item.price * item.quantity;
        count += item.quantity;

        const card = document.createElement("div");
        card.className = "cart-item";

        if (item.image_url) {
            const image = document.createElement("img");
            image.src = item.image_url;
            image.alt = item.name;
            card.appendChild(image);
        }

        const info = document.createElement("div");
        info.className = "cart-item-info";

        const name = document.createElement("h3");
        name.textContent = item.name;

        const details = document.createElement("p");
        details.textContent = `₦${item.price.toLocaleString()} × ${item.quantity}`;

        const minus = document.createElement("button");
        minus.textContent = "-";
        minus.onclick = () => changeQuantity(index, -1);

        const plus = document.createElement("button");
        plus.textContent = "+";
        plus.onclick = () => changeQuantity(index, 1);

        const remove = document.createElement("button");
        remove.textContent = "Remove";
        remove.onclick = () => removeItem(index);

        info.append(name, details, minus, plus, remove);
        card.appendChild(info);
        items.appendChild(card);
    });

    document.getElementById("cart-total").textContent =
        total.toLocaleString();

    document.getElementById("cart-count").textContent = count;
}

// CHANGE QUANTITY
function changeQuantity(index, amount) {
    cart[index].quantity += amount;

    if (cart[index].quantity <= 0) {
        cart.splice(index, 1);
    }

    updateCart();
}

// REMOVE CART ITEM
function removeItem(index) {
    cart.splice(index, 1);
    updateCart();
}

// CHECKOUT
function checkout() {
    if (!cart.length) {
        alert("Your cart is empty!");
        return;
    }

    document.getElementById("checkout-form").hidden = false;
    document.getElementById("checkout-form")
        .scrollIntoView({ behavior: "smooth" });
}

// SUBMIT ORDER AND OPEN WHATSAPP
async function placeOrder() {
    const name = document.getElementById("customer-name").value.trim();
    const phone = document.getElementById("customer-phone").value.trim();
    const address = document.getElementById("customer-address").value.trim();
    const button = document.querySelector("#checkout-form button");

    if (!cart.length) {
        alert("Your cart is empty!");
        return;
    }

    if (!name || !phone || !address) {
        alert("Please fill in all delivery details.");
        return;
    }

    const total = cart.reduce(
        (sum, item) => sum + item.price * item.quantity,
        0
    );

    const orderItems = cart.map(item => ({
        product_id: item.id,
        name: item.name,
        price: item.price,
        quantity: item.quantity,
        image_url: item.image_url
    }));

    const whatsappTab = window.open("about:blank", "_blank");

    button.disabled = true;
    button.textContent = "Submitting...";

    try {
        const { error } = await client
            .from("orders")
            .insert([{
                customer_name: name,
                customer_phone: phone,
                delivery_address: address,
                items: orderItems,
                total,
                status: "Pending"
            }]);

        if (error) {
            console.error(error);
            if (whatsappTab) whatsappTab.close();
            alert("Order could not be submitted. Please try again.");
            return;
        }

        let message = `🎄 NEW JD SHOP ORDER 🎄\n\n`;
        message += `Customer: ${name}\n`;
        message += `Phone: ${phone}\n`;
        message += `Delivery Address: ${address}\n\n`;
        message += `ORDER DETAILS:\n`;

        orderItems.forEach((item, index) => {
            message += `${index + 1}. ${item.name}\n`;
            message += `Quantity: ${item.quantity}\n`;
            message += `Price: ₦${(item.price * item.quantity).toLocaleString()}\n\n`;
        });

        message += `TOTAL: ₦${total.toLocaleString()}\n\n`;
        message += `Please confirm this order.`;

        const whatsappURL =
            `https://wa.me/${WHATSAPP_NUMBER}?text=${encodeURIComponent(message)}`;

        cart = [];
        updateCart();

        document.getElementById("customer-name").value = "";
        document.getElementById("customer-phone").value = "";
        document.getElementById("customer-address").value = "";
        document.getElementById("checkout-form").hidden = true;

        alert("🎄 Order saved! WhatsApp will open so you can send the order.");

        if (whatsappTab) {
            whatsappTab.location.href = whatsappURL;
        } else {
            window.location.href = whatsappURL;
        }

    } catch (error) {
        console.error(error);
        if (whatsappTab) whatsappTab.close();
        alert("Something went wrong. Please try again.");
    } finally {
        button.disabled = false;
        button.textContent = "Place Order";
    }
}

// PRODUCT REVIEWS
function populateReviewProducts() {
    const select = document.getElementById("review-product");
    if (!select) return;

    select.innerHTML = '<option value="">Choose a product</option>';

    products.forEach(product => {
        const option = document.createElement("option");
        option.value = product.id;
        option.textContent = product.name;
        select.appendChild(option);
    });
}

// LOAD APPROVED REVIEWS
async function loadReviews() {
    const container = document.getElementById("reviews-list");
    if (!container) return;

    const { data, error } = await client
        .from("product_reviews")
        .select("customer_name, rating, review, created_at")
        .eq("approved", true)
        .order("created_at", { ascending: false });

    if (error) {
        container.textContent = "Could not load reviews.";
        console.error(error);
        return;
    }

    container.replaceChildren();

    if (!data.length) {
        container.textContent = "No approved reviews yet.";
        return;
    }

    data.forEach(item => {
        const card = document.createElement("div");
        card.className = "review-card";

        const heading = document.createElement("h3");
        heading.textContent = item.customer_name;

        const stars = document.createElement("p");
        stars.textContent = "⭐".repeat(item.rating);

        const review = document.createElement("p");
        review.textContent = item.review;

        card.append(heading, stars, review);
        container.appendChild(card);
    });
}

// SUBMIT REVIEW
const reviewForm = document.getElementById("review-form");

if (reviewForm) {
    reviewForm.addEventListener("submit", async event => {
        event.preventDefault();

        const name = document.getElementById("review-name").value.trim();
        const productId = document.getElementById("review-product").value;
        const rating = Number(document.getElementById("review-rating").value);
        const review = document.getElementById("review-text").value.trim();

        if (!name || !productId || !rating || !review) {
            alert("Please complete all review details.");
            return;
        }

        const button = reviewForm.querySelector("button");
        button.disabled = true;
        button.textContent = "Submitting...";

        const { error } = await client
            .from("product_reviews")
            .insert([{
                product_id: productId,
                customer_name: name,
                rating,
                review
            }]);

        button.disabled = false;
        button.textContent = "Submit Review";

        if (error) {
            console.error(error);
            alert("Review could not be submitted.");
            return;
        }

        alert("Review submitted! It will appear after approval.");
        reviewForm.reset();
    });
}

// FLOATING WHATSAPP SUPPORT BUTTON
const supportButton = document.createElement("a");

supportButton.href =
    "https://wa.me/" + WHATSAPP_NUMBER + "?text=" +
    encodeURIComponent("Hello JD SHOP, I need some assistance.");

supportButton.target = "_blank";
supportButton.rel = "noopener noreferrer";
supportButton.textContent = "💬 Chat with us";
supportButton.setAttribute("aria-label", "Chat with JD SHOP on WhatsApp");

supportButton.style.cssText = `
    position: fixed;
    bottom: 22px;
    right: 18px;
    z-index: 9998;
    background: #25D366;
    color: white;
    padding: 15px 20px;
    border-radius: 40px;
    font-size: 16px;
    font-weight: bold;
    text-decoration: none;
    box-shadow: 0 4px 15px rgba(0,0,0,.25);
`;

document.body.appendChild(supportButton);

// START JD SHOP
setupMobileMenu();
loadProducts();
loadReviews();
