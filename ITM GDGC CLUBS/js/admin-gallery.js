
document.addEventListener("DOMContentLoaded", async () => {

    const form = document.getElementById("gallery-form");
    const galleryList = document.getElementById("gallery-list");
    const message = document.getElementById("form-message");
    const formHeading = document.getElementById("form-heading");
    const saveButton = document.getElementById("save-gallery-btn");
    const cancelButton = document.getElementById("cancel-edit-btn");

    const titleInput = document.getElementById("gallery-title");
    const imageInput = document.getElementById("gallery-image-file");
    const captionInput = document.getElementById("gallery-caption");
    const eventInput = document.getElementById("gallery-event-name");
    const orderInput = document.getElementById("gallery-sort-order");

    const preview = document.getElementById("image-preview");
    const previewMessage = document.getElementById("current-image-message");

    const BUCKET = "gallery-images";
    const MAX_FILE_SIZE = 5 * 1024 * 1024;

    let editingId = null;
    let currentImageUrl = "";
    let currentPreviewUrl = null;

    // Check login session
    const { data: sessionData, error: sessionError } =
        await supabaseClient.auth.getSession();

    if (sessionError || !sessionData.session) {
        window.location.href = "admin-login.html";
        return;
    }

    // Verify Super Admin
    const userId = sessionData.session.user.id;

    const { data: admin, error: adminError } = await supabaseClient
        .from("admins")
        .select("role")
        .eq("user_id", userId)
        .maybeSingle();

    if (adminError || !admin || admin.role !== "super_admin") {
        await supabaseClient.auth.signOut();
        window.location.href = "admin-login.html";
        return;
    }

    // Preview selected image
    imageInput.addEventListener("change", () => {

        const file = imageInput.files[0];

        if (currentPreviewUrl) {
            URL.revokeObjectURL(currentPreviewUrl);
            currentPreviewUrl = null;
        }

        if (!file) {
            if (currentImageUrl) {
                preview.src = currentImageUrl;
                preview.style.display = "block";
            } else {
                preview.style.display = "none";
            }
            return;
        }

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            alert("Please select a JPG, PNG or WebP image.");
            imageInput.value = "";
            return;
        }

        if (file.size > MAX_FILE_SIZE) {
            alert("Image size must be 5 MB or less.");
            imageInput.value = "";
            return;
        }

        currentPreviewUrl = URL.createObjectURL(file);
        preview.src = currentPreviewUrl;
        preview.style.display = "block";
    });

    // Load gallery images
    async function loadGallery() {

        galleryList.textContent = "Loading gallery images...";

        const { data, error } = await supabaseClient
            .from("gallery")
            .select("*")
            .order("sort_order", { ascending: true })
            .order("created_at", { ascending: false });

        if (error) {
            console.error(error);
            galleryList.textContent = "Unable to load gallery images.";
            return;
        }

        galleryList.replaceChildren();

        if (!data || data.length === 0) {
            galleryList.textContent = "No gallery images added yet.";
            return;
        }

        data.forEach(item => {

            const card = document.createElement("article");
            card.className = "gallery-card";

            const image = document.createElement("img");
            image.src = item.image_url;
            image.alt = item.title || "Gallery image";
            image.loading = "lazy";

            const content = document.createElement("div");
            content.className = "gallery-card-content";

            const title = document.createElement("h3");
            title.textContent = item.title || "";

            const caption = document.createElement("p");
            caption.textContent = item.caption || "";

            const eventName = document.createElement("p");
            eventName.textContent = item.event_name
                ? `Event: ${item.event_name}`
                : "";

            const actions = document.createElement("div");
            actions.className = "gallery-actions";

            const editButton = document.createElement("button");
            editButton.type = "button";
            editButton.className = "edit-btn";
            editButton.textContent = "Edit";

            editButton.addEventListener("click", () => {

                editingId = item.id;
                currentImageUrl = item.image_url || "";

                titleInput.value = item.title || "";
                captionInput.value = item.caption || "";
                eventInput.value = item.event_name || "";
                orderInput.value = item.sort_order ?? 0;

                imageInput.value = "";

                preview.src = currentImageUrl;
                preview.style.display = currentImageUrl ? "block" : "none";

                previewMessage.textContent =
                    "Choose a new image only if you want to replace the current one.";

                formHeading.textContent = "Edit Gallery Image";
                saveButton.textContent = "Update Image";
                cancelButton.style.display = "inline-block";

                message.textContent = "";
                form.scrollIntoView({ behavior: "smooth" });
            });

            const deleteButton = document.createElement("button");
            deleteButton.type = "button";
            deleteButton.className = "delete-btn";
            deleteButton.textContent = "Delete";

            deleteButton.addEventListener("click", async () => {

                if (!confirm("Are you sure you want to delete this image?")) {
                    return;
                }

                const { error } = await supabaseClient
                    .from("gallery")
                    .delete()
                    .eq("id", item.id);

                if (error) {
                    alert("Delete failed: " + error.message);
                    return;
                }

                // Remove the image from Storage if it belongs to our bucket
                await removeStoredImage(item.image_url);

                if (editingId === item.id) {
                    resetForm();
                }

                alert("Gallery image deleted successfully!");
                await loadGallery();
            });

            actions.append(editButton, deleteButton);
            content.append(title, caption, eventName, actions);
            card.append(image, content);

            galleryList.appendChild(card);
        });
    }

    // Get Storage file path from its public URL
    function getStoragePath(imageUrl) {

        if (!imageUrl) return null;

        try {
            const url = new URL(imageUrl);
            const marker = `/storage/v1/object/public/${BUCKET}/`;
            const index = url.pathname.indexOf(marker);

            if (index === -1) return null;

            return decodeURIComponent(
                url.pathname.substring(index + marker.length)
            );

        } catch {
            return null;
        }
    }

    // Delete an old Storage image
    async function removeStoredImage(imageUrl) {

        const path = getStoragePath(imageUrl);

        if (!path) return;

        const { error } = await supabaseClient.storage
            .from(BUCKET)
            .remove([path]);

        if (error) {
            console.error("Storage cleanup failed:", error);
        }
    }

    // Upload selected image
    async function uploadImage(file) {

        if (!file) return currentImageUrl;

        if (!["image/jpeg", "image/png", "image/webp"].includes(file.type)) {
            throw new Error("Only JPG, PNG and WebP images are allowed.");
        }

        if (file.size > MAX_FILE_SIZE) {
            throw new Error("Image size must be 5 MB or less.");
        }

        const extension = {
            "image/jpeg": "jpg",
            "image/png": "png",
            "image/webp": "webp"
        }[file.type];

        const filePath =
            `${Date.now()}-${crypto.randomUUID()}.${extension}`;

        const { error: uploadError } = await supabaseClient.storage
            .from(BUCKET)
            .upload(filePath, file, {
                contentType: file.type,
                upsert: false
            });

        if (uploadError) {
            throw uploadError;
        }

        const { data } = supabaseClient.storage
            .from(BUCKET)
            .getPublicUrl(filePath);

        return data.publicUrl;
    }

    // Reset form
    function resetForm() {

        form.reset();

        editingId = null;
        currentImageUrl = "";

        if (currentPreviewUrl) {
            URL.revokeObjectURL(currentPreviewUrl);
            currentPreviewUrl = null;
        }

        preview.src = "";
        preview.style.display = "none";

        previewMessage.textContent = "Select an image from your computer.";

        formHeading.textContent = "Add New Gallery Image";
        saveButton.textContent = "Add Image";
        cancelButton.style.display = "none";

        orderInput.value = 0;
        message.textContent = "";
    }

    cancelButton.addEventListener("click", resetForm);

    // Add or update gallery image
    form.addEventListener("submit", async (event) => {

        event.preventDefault();

        const file = imageInput.files[0];

        if (!editingId && !file) {
            message.textContent = "Please select an image.";
            return;
        }

        saveButton.disabled = true;
        message.textContent = "Uploading and saving image...";

        let newImageUrl = currentImageUrl;

        try {

            if (file) {
                newImageUrl = await uploadImage(file);
            }

            const galleryData = {
                title: titleInput.value.trim(),
                image_url: newImageUrl,
                caption: captionInput.value.trim(),
                event_name: eventInput.value.trim(),
                sort_order: Number(orderInput.value) || 0
            };

            let result;

            if (editingId !== null) {

                result = await supabaseClient
                    .from("gallery")
                    .update(galleryData)
                    .eq("id", editingId);

            } else {

                result = await supabaseClient
                    .from("gallery")
                    .insert([galleryData]);
            }

            if (result.error) {
                throw result.error;
            }

            // Delete previous image only after successful update
            if (editingId !== null && file && currentImageUrl) {
                await removeStoredImage(currentImageUrl);
            }

            message.textContent = "Gallery image saved successfully!";

            resetForm();
            await loadGallery();

        } catch (error) {

            console.error(error);
            message.textContent = "Error: " + error.message;

        } finally {
            saveButton.disabled = false;
        }
    });

    await loadGallery();

});
