
const SUPABASE_URL = "https://jjsraqskinhclpnwjewn.supabase.co";
const SUPABASE_PUBLISHABLE_KEY = "sb_publishable_B_hmDM558ksfncXf2ZomfA_2dSMzHbb";

const { createClient } = supabase;
const client = createClient(SUPABASE_URL, SUPABASE_PUBLISHABLE_KEY);

const $ = id => document.getElementById(id);

const loginSection = $("login-section");
const dashboard = $("dashboard");
const loginMessage = $("login-message");

// VERIFY ADMIN
async function verifyAdmin() {
    const { data: { user }, error } = await client.auth.getUser();

    if (error || !user) {
        loginMessage.textContent = "Please log in.";
        return false;
    }

    const { data, error: adminError } = await client
        .from("shop_admins")
        .select("user_id")
        .eq("user_id", user.id)
        .maybeSingle();

    if (adminError || !data) {
        loginMessage.textContent = "Admin verification failed.";
        return false;
    }

    return true;
}

// SHOW DASHBOARD
async function showDashboard() {
    const allowed = await verifyAdmin();

    if (!allowed) {
        dashboard.hidden = true;
        loginSection.hidden = false;
        return;
    }

    loginSection.hidden = true;
    dashboard.hidden = false;

    await Promise.all([
        loadProducts(),
        loadOrders(),
        loadReviews()
    ]);
}

// LOGIN
$("login-button").onclick = async () => {
    const email = $("email").value.trim();
    const password = $("password").value;

    if (!email || !password) {
        loginMessage.textContent = "Enter email and password.";
        return;
    }

    loginMessage.textContent = "Logging in...";

    const { error } = await client.auth.signInWithPassword({
        email,
        password
    });

    if (error) {
        loginMessage.textContent = error.message;
        return;
    }

    await showDashboard();
};

// LOGOUT
$("logout-button").onclick = async () => {
    await client.auth.signOut();
    dashboard.hidden = true;
    loginSection.hidden = false;
    loginMessage.textContent = "Logged out.";
};

// UPLOAD FILE
async function uploadProductFile(bucket, file, userId) {
    const safeName = file.name.replace(/[^a-zA-Z0-9._-]/g, "-");
    const path = `${userId}/${Date.now()}-${Math.random().toString(36).slice(2)}-${safeName}`;

    const { error } = await client.storage
        .from(bucket)
        .upload(path, file);

    if (error) throw error;

    const url = client.storage.from(bucket).getPublicUrl(path).data.publicUrl;

    return { path, url };
}

// ADD PRODUCT
$("add-product-button").onclick = async () => {
    const name = $("product-name").value.trim();
    const priceInput = $("product-price").value.trim();
    const price = Number(priceInput);
    const description = $("product-description").value.trim();

    const imageFile = $("product-image").files[0];
    const videoFile = $("product-video").files[0];

    const message = $("product-message");
    const button = $("add-product-button");

    if (!name || !priceInput || !Number.isFinite(price) || price <= 0) {
        message.textContent = "Enter a product name and valid price.";
        return;
    }

    if (!imageFile && !videoFile) {
        message.textContent = "Choose an image, a video, or both.";
        return;
    }

    if (imageFile && !imageFile.type.startsWith("image/")) {
        message.textContent = "Choose a valid image.";
        return;
    }

    if (videoFile && !videoFile.type.startsWith("video/")) {
        message.textContent = "Choose a valid video.";
        return;
    }

    if (videoFile && videoFile.size > 50 * 1024 * 1024) {
        message.textContent = "Video must be 50MB or smaller.";
        return;
    }

    button.disabled = true;

    let imagePath = null;
    let videoPath = null;

    try {
        const { data: { user }, error: userError } = await client.auth.getUser();
        if (userError || !user) throw new Error("Please log in again.");

        let imageUrl = null;
        let videoUrl = null;

        if (imageFile) {
            message.textContent = "Uploading image...";
            const uploaded = await uploadProductFile("products", imageFile, user.id);
            imagePath = uploaded.path;
            imageUrl = uploaded.url;
        }

        if (videoFile) {
            message.textContent = "Uploading video...";
            const uploaded = await uploadProductFile("product-videos", videoFile, user.id);
            videoPath = uploaded.path;
            videoUrl = uploaded.url;
        }

        message.textContent = "Saving product...";

        const { error } = await client.from("products").insert({
            name,
            price,
            description,
            image_url: imageUrl,
            image_path: imagePath,
            video_url: videoUrl,
            video_path: videoPath
        });

        if (error) throw error;

        message.textContent = "Product added successfully! 🎉";

        $("product-name").value = "";
        $("product-price").value = "";
        $("product-description").value = "";
        $("product-image").value = "";
        $("product-video").value = "";

        await loadProducts();

    } catch (error) {
        console.error(error);

        if (imagePath) await client.storage.from("products").remove([imagePath]);
        if (videoPath) await client.storage.from("product-videos").remove([videoPath]);

        message.textContent = error.message || "Product upload failed.";
    } finally {
        button.disabled = false;
    }
};

// LOAD PRODUCTS
async function loadProducts() {
    const list = $("product-list");
    list.textContent = "Loading products...";

    const { data, error } = await client
        .from("products")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        list.textContent = error.message;
        return;
    }

    list.replaceChildren();

    if (!data || !data.length) {
        list.textContent = "No products added yet.";
        return;
    }

    data.forEach(product => {
        const card = document.createElement("div");
        card.className = "product";
        card.style.marginBottom = "20px";

        if (product.image_url) {
            const image = document.createElement("img");
            image.src = product.image_url;
            image.alt = product.name;
            image.style.width = "130px";
            card.appendChild(image);
        }

        const title = document.createElement("h3");
        title.textContent = product.name;

        const price = document.createElement("p");
        price.textContent = "₦" + Number(product.price).toLocaleString();

        const description = document.createElement("p");
        description.textContent = product.description || "";

        card.append(title, price, description);

        if (product.video_url) {
            const video = document.createElement("video");
            video.src = product.video_url;
            video.controls = true;
            video.preload = "metadata";
            video.style.width = "100%";
            video.style.maxWidth = "350px";
            card.appendChild(video);
        }

        const editButton = document.createElement("button");
        editButton.textContent = "Edit Product ✏️";
        editButton.onclick = () => editProduct(product);

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete";
        deleteButton.style.marginLeft = "8px";
        deleteButton.onclick = () => deleteProduct(product);

        card.append(editButton, deleteButton);
        list.appendChild(card);
    });
}

// EDIT PRODUCT
function editProduct(product) {
    $("edit-section").hidden = false;

    $("edit-product-id").value = product.id;
    $("edit-product-name").value = product.name;
    $("edit-product-price").value = product.price;
    $("edit-product-description").value = product.description || "";

    $("edit-product-image").value = "";
    $("edit-product-video").value = "";
    $("edit-message").textContent = "";

    $("edit-section").scrollIntoView({ behavior: "smooth" });
}

// CANCEL EDIT
$("cancel-edit-button").onclick = () => {
    $("edit-section").hidden = true;
};

// SAVE EDIT
$("save-edit-button").onclick = async () => {
    const id = $("edit-product-id").value;
    const name = $("edit-product-name").value.trim();
    const priceInput = $("edit-product-price").value.trim();
    const price = Number(priceInput);
    const description = $("edit-product-description").value.trim();

    const imageFile = $("edit-product-image").files[0];
    const videoFile = $("edit-product-video").files[0];

    const message = $("edit-message");
    const button = $("save-edit-button");

    if (!name || !priceInput || !Number.isFinite(price) || price <= 0) {
        message.textContent = "Enter a valid product name and price.";
        return;
    }

    if (imageFile && !imageFile.type.startsWith("image/")) {
        message.textContent = "Choose a valid image.";
        return;
    }

    if (videoFile && !videoFile.type.startsWith("video/")) {
        message.textContent = "Choose a valid video.";
        return;
    }

    if (videoFile && videoFile.size > 50 * 1024 * 1024) {
        message.textContent = "Video must be 50MB or smaller.";
        return;
    }

    button.disabled = true;

    let newImagePath = null;
    let newVideoPath = null;

    try {
        const { data: oldProduct, error: fetchError } = await client
            .from("products")
            .select("*")
            .eq("id", id)
            .single();

        if (fetchError) throw fetchError;

        const { data: { user }, error: userError } = await client.auth.getUser();
        if (userError || !user) throw new Error("Please log in again.");

        const changes = { name, price, description };

        if (imageFile) {
            const uploaded = await uploadProductFile("products", imageFile, user.id);
            newImagePath = uploaded.path;
            changes.image_url = uploaded.url;
            changes.image_path = uploaded.path;
        }

        if (videoFile) {
            const uploaded = await uploadProductFile("product-videos", videoFile, user.id);
            newVideoPath = uploaded.path;
            changes.video_url = uploaded.url;
            changes.video_path = uploaded.path;
        }

        const { error } = await client
            .from("products")
            .update(changes)
            .eq("id", id);

        if (error) throw error;

        if (imageFile && oldProduct.image_path) {
            await client.storage.from("products").remove([oldProduct.image_path]);
        }

        if (videoFile && oldProduct.video_path) {
            await client.storage.from("product-videos").remove([oldProduct.video_path]);
        }

        message.textContent = "Product updated successfully! 🎉";
        $("edit-section").hidden = true;

        await loadProducts();

    } catch (error) {
        console.error(error);

        if (newImagePath) await client.storage.from("products").remove([newImagePath]);
        if (newVideoPath) await client.storage.from("product-videos").remove([newVideoPath]);

        message.textContent = error.message || "Could not update product.";
    } finally {
        button.disabled = false;
    }
};

// DELETE PRODUCT
async function deleteProduct(product) {
    if (!confirm("Delete " + product.name + "?")) return;

    const { error } = await client
        .from("products")
        .delete()
        .eq("id", product.id);

    if (error) {
        alert(error.message);
        return;
    }

    if (product.image_path) {
        await client.storage.from("products").remove([product.image_path]);
    }

    if (product.video_path) {
        await client.storage.from("product-videos").remove([product.video_path]);
    }

    await loadProducts();
}

// LOAD ORDERS
async function loadOrders() {
    const list = $("orders-list");
    list.textContent = "Loading customer orders...";

    const { data, error } = await client
        .from("orders")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        list.textContent = "Could not load orders: " + error.message;
        return;
    }

    list.replaceChildren();

    if (!data || !data.length) {
        list.textContent = "No customer orders yet.";
        return;
    }

    data.forEach(order => {
        const card = document.createElement("div");
        card.className = "product";
        card.style.marginBottom = "20px";
        card.style.padding = "15px";
        card.style.border = "1px solid #ccc";

        const heading = document.createElement("h3");
        heading.textContent = "Order #" + String(order.id).slice(0, 8);

        const customer = document.createElement("p");
        customer.textContent = "Customer: " + (order.customer_name || "");

        const phone = document.createElement("p");
        phone.textContent = "Phone: " + (order.customer_phone || "");

        const address = document.createElement("p");
        address.textContent = "Address: " + (order.delivery_address || "");

        const itemsTitle = document.createElement("h4");
        itemsTitle.textContent = "Items ordered:";

        card.append(heading, customer, phone, address, itemsTitle);

        (Array.isArray(order.items) ? order.items : []).forEach(item => {
            const product = document.createElement("p");
            product.textContent =
                `${item.name} × ${item.quantity} — ₦${Number(item.price).toLocaleString()}`;
            card.appendChild(product);
        });

        const total = document.createElement("h3");
        total.textContent = "Total: ₦" + Number(order.total).toLocaleString();

        const status = document.createElement("p");
        status.textContent = "Status: " + (order.status || "");

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete Order 🗑️";
        deleteButton.style.background = "#dc2626";
        deleteButton.style.color = "white";
        deleteButton.style.padding = "10px";
        deleteButton.style.marginTop = "10px";
        deleteButton.onclick = () => deleteOrder(order.id);

        card.append(total, status, deleteButton);
        list.appendChild(card);
    });
}

// DELETE ORDER
async function deleteOrder(orderId) {
    if (!confirm("Permanently delete this customer order?")) return;

    const { error } = await client
        .from("orders")
        .delete()
        .eq("id", orderId);

    if (error) {
        alert("Could not delete order: " + error.message);
        return;
    }

    alert("Order deleted successfully.");
    await loadOrders();
}

$("refresh-orders-button").onclick = loadOrders;

// LOAD REVIEWS
async function loadReviews() {
    const list = $("reviews-list");
    list.textContent = "Loading reviews...";

    const { data, error } = await client
        .from("product_reviews")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        list.textContent = "Could not load reviews: " + error.message;
        return;
    }

    list.replaceChildren();

    if (!data || !data.length) {
        list.textContent = "No customer reviews yet.";
        return;
    }

    data.forEach(review => {
        const card = document.createElement("div");
        card.className = "product";
        card.style.marginBottom = "20px";
        card.style.padding = "15px";
        card.style.border = "1px solid #ccc";

        const name = document.createElement("h3");
        name.textContent = review.customer_name || "Customer";

        const rating = document.createElement("p");
        rating.textContent = "Rating: " + "⭐".repeat(
            Math.max(0, Math.min(5, Number(review.rating) || 0))
        );

        const content = document.createElement("p");
        content.textContent = review.review || "";

        const status = document.createElement("p");
        status.textContent = review.approved
            ? "Status: Approved"
            : "Status: Pending approval";

        card.append(name, rating, content, status);

        if (!review.approved) {
            const approveButton = document.createElement("button");
            approveButton.textContent = "Approve Review";
            approveButton.onclick = () => approveReview(review.id);
            card.appendChild(approveButton);
        }

        const deleteButton = document.createElement("button");
        deleteButton.textContent = "Delete Review";
        deleteButton.style.marginLeft = "8px";
        deleteButton.onclick = () => deleteReview(review.id);

        card.appendChild(deleteButton);
        list.appendChild(card);
    });
}

// APPROVE REVIEW
async function approveReview(id) {
    const { error } = await client
        .from("product_reviews")
        .update({ approved: true })
        .eq("id", id);

    if (error) {
        alert("Could not approve review: " + error.message);
        return;
    }

    await loadReviews();
}

// DELETE REVIEW
async function deleteReview(id) {
    if (!confirm("Are you sure you want to delete this review?")) return;

    const { error } = await client
        .from("product_reviews")
        .delete()
        .eq("id", id);

    if (error) {
        alert("Could not delete review: " + error.message);
        return;
    }

    await loadReviews();
}

$("refresh-reviews-button").onclick = loadReviews;

// START ADMIN
async function startAdmin() {
    const { data: { session } } = await client.auth.getSession();

    if (session) {
        await showDashboard();
    }
}

startAdmin();
