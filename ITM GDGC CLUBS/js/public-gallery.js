
document.addEventListener("DOMContentLoaded", async () => {

    const galleryGrid = document.getElementById("public-gallery-grid");

    if (!galleryGrid) return;

    galleryGrid.textContent = "Loading gallery images...";

    const { data, error } = await supabaseClient
        .from("gallery")
        .select("id, title, image_url, caption, event_name, sort_order")
        .order("sort_order", { ascending: true })
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Gallery loading error:", error);
        galleryGrid.textContent = "Unable to load gallery images.";
        return;
    }

    galleryGrid.replaceChildren();

    if (!data || data.length === 0) {
        galleryGrid.textContent = "New community moments coming soon!";
        return;
    }

    data.forEach((item, index) => {

        const card = document.createElement("div");
        card.className = "gallery-item";

        const image = document.createElement("img");
        image.src = item.image_url;
        image.alt = item.title || "GDGC ITM gallery image";
        image.loading = "lazy";

        const caption = document.createElement("div");
        caption.className = "gallery-caption";

        const number = document.createElement("span");
        number.textContent = String(index + 1).padStart(2, "0");

        const details = document.createElement("div");

        const title = document.createElement("h3");
        title.textContent = item.title || "GDGC Community Moment";

        details.appendChild(title);

        if (item.caption) {
            const description = document.createElement("p");
            description.textContent = item.caption;
            details.appendChild(description);
        }

        if (item.event_name) {
            const eventName = document.createElement("p");
            eventName.textContent = item.event_name;
            details.appendChild(eventName);
        }

        caption.append(number, details);
        card.append(image, caption);

        galleryGrid.appendChild(card);

    });

});
