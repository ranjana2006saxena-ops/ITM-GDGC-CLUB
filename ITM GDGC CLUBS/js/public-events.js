
document.addEventListener("DOMContentLoaded", async () => {
    const eventsContainer = document.getElementById("public-events-list");

    if (!eventsContainer) return;

    eventsContainer.textContent = "Loading events...";

    const { data: events, error } = await supabaseClient
        .from("events")
        .select("*")
        .order("created_at", { ascending: false });

    if (error) {
        console.error("Error loading events:", error);
        eventsContainer.textContent = "Unable to load events right now.";
        return;
    }

    const visibleEvents = events.filter(
        event => event.status !== "cancelled"
    );

    if (visibleEvents.length === 0) {
        eventsContainer.textContent = "No additional events announced yet. Stay tuned!";
        return;
    }

    eventsContainer.replaceChildren();

    visibleEvents.forEach(event => {
        const card = document.createElement("article");
        card.className = "public-event-card";

        if (event.poster_url) {
            const poster = document.createElement("img");
            poster.src = event.poster_url;
            poster.alt = event.title || "Event poster";
            poster.className = "public-event-poster";
            card.appendChild(poster);
        }

        const content = document.createElement("div");
        content.className = "public-event-content";

        const status = document.createElement("span");
        status.className = "public-event-status";
        status.textContent = event.status || "Event";

        const title = document.createElement("h3");
        title.textContent = event.title;

        const description = document.createElement("p");
        description.textContent = event.description || "";

        const details = document.createElement("div");
        details.className = "public-event-details";

        const date = document.createElement("p");
        date.textContent = event.event_date
            ? `📅 ${event.event_date}`
            : "";

        const time = document.createElement("p");
        time.textContent = event.event_time
            ? `🕒 ${event.event_time}`
            : "";

        const location = document.createElement("p");
        location.textContent = event.location
            ? `📍 ${event.location}`
            : "";

        details.append(date, time, location);
        content.append(status, title, description, details);
        card.appendChild(content);

        eventsContainer.appendChild(card);
    });
});
