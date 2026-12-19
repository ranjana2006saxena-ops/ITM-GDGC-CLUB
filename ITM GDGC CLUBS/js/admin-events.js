
document.addEventListener("DOMContentLoaded", async () => {

    const eventForm = document.getElementById("event-form");
    const eventsList = document.getElementById("events-list");
    const message = document.getElementById("form-message");
    const saveButton = document.getElementById("save-event-btn");
    const cancelButton = document.getElementById("cancel-edit-btn");

    let editingEventId = null;

    // Check Supabase connection
    if (!window.supabase || typeof supabaseClient === "undefined") {
        eventsList.textContent = "Supabase connection failed.";
        return;
    }

    // Verify logged-in Super Admin
    const { data: sessionData } = await supabaseClient.auth.getSession();

    if (!sessionData.session) {
        window.location.href = "admin-login.html";
        return;
    }

    const { data: admin, error: adminError } = await supabaseClient
        .from("admins")
        .select("role")
        .eq("user_id", sessionData.session.user.id)
        .maybeSingle();

    if (adminError || !admin || admin.role !== "super_admin") {
        await supabaseClient.auth.signOut();
        window.location.href = "admin-login.html";
        return;
    }

    // Load all events
    async function loadEvents() {

        eventsList.textContent = "Loading events...";

        const { data, error } = await supabaseClient
            .from("events")
            .select("*")
            .order("created_at", { ascending: false });

        if (error) {
            eventsList.textContent = "Unable to load events: " + error.message;
            return;
        }

        eventsList.innerHTML = "";

const eventCount = document.getElementById("event-count");

if (eventCount) {
    eventCount.textContent =
        `${data ? data.length : 0} Events`;
}

if (!data || data.length === 0) {
    eventsList.textContent = "No events added yet.";
    return;
}

        data.forEach(event => {

            const item = document.createElement("div");
            item.className = "event-item";

            const title = document.createElement("h3");
            title.textContent = event.title || "Untitled Event";

            const date = document.createElement("p");
            date.textContent = "Date: " + (event.event_date || "Not specified");

            const time = document.createElement("p");
            time.textContent = "Time: " + (event.event_time || "Not specified");

            const status = document.createElement("p");
status.textContent = "Status: " + (event.status || "Not specified");

const location = document.createElement("p");
location.textContent = "Location: " + (event.location || "Not specified");

const description = document.createElement("p");
description.textContent = event.description || "No description provided.";

const poster = document.createElement("p");
poster.textContent = event.poster_url
    ? "Poster: Available"
    : "Poster: Not added";
            const actions = document.createElement("div");
            actions.className = "event-actions";

            const editButton = document.createElement("button");
            editButton.className = "edit-btn";
            editButton.textContent = "✏️ Edit Event";
            editButton.addEventListener("click", () => editEvent(event));

            const deleteButton = document.createElement("button");
            deleteButton.className = "delete-btn";
     deleteButton.textContent = "🗑 Delete Event";
            deleteButton.addEventListener("click", () => deleteEvent(event.id));

            actions.append(editButton, deleteButton);
           item.append(
    title,
    date,
    time,
    location,
    status,
    description,
    poster,
    actions
);
            eventsList.appendChild(item);
        });
    }

    // Add or update an event
    eventForm.addEventListener("submit", async (e) => {

        e.preventDefault();

        saveButton.disabled = true;
        saveButton.textContent = "Saving...";
        message.textContent = "";

        const eventData = {
            title: document.getElementById("event-title").value.trim(),
            description: document.getElementById("event-description").value.trim(),
            event_date: document.getElementById("event-date").value || null,
            event_time: document.getElementById("event-time").value.trim(),
            location: document.getElementById("event-location").value.trim(),
            poster_url: document.getElementById("event-poster").value.trim(),
            status: document.getElementById("event-status").value
        };

        try {

            let result;

            if (editingEventId !== null) {
                result = await supabaseClient
                    .from("events")
                    .update(eventData)
                    .eq("id", editingEventId);
            } else {
                result = await supabaseClient
                    .from("events")
                    .insert([eventData]);
            }

            if (result.error) {
                throw result.error;
            }

            message.textContent = editingEventId !== null
                ? "Event updated successfully!"
                : "Event added successfully!";

            message.style.color = "green";

            resetForm();
            await loadEvents();

        } catch (error) {

            message.textContent = "Error: " + error.message;
            message.style.color = "red";

        } finally {

            saveButton.disabled = false;
            saveButton.textContent = "Save Event";

        }
    });

    // Edit event
    function editEvent(event) {

        editingEventId = event.id;

        document.getElementById("event-title").value = event.title || "";
        document.getElementById("event-description").value = event.description || "";
        document.getElementById("event-date").value = event.event_date || "";
        document.getElementById("event-time").value = event.event_time || "";
        document.getElementById("event-location").value = event.location || "";
        document.getElementById("event-poster").value = event.poster_url || "";
        document.getElementById("event-status").value = event.status || "upcoming";

        document.getElementById("form-heading").textContent = "Edit Event";
        saveButton.textContent = "Update Event";
        cancelButton.style.display = "inline-block";

        window.scrollTo({ top: 0, behavior: "smooth" });
    }

    // Delete event
    async function deleteEvent(id) {

const confirmed = confirm(
    "Delete this event permanently?\n\nThis action cannot be undone."
);
        if (!confirmed) return;

        const { error } = await supabaseClient
            .from("events")
            .delete()
            .eq("id", id);

        if (error) {
            alert("Unable to delete event: " + error.message);
            return;
        }

        alert("Event deleted successfully!");
        await loadEvents();
    }

    // Reset form
    function resetForm() {

        eventForm.reset();
        editingEventId = null;

        document.getElementById("form-heading").textContent = "Add New Event";
        saveButton.textContent = "Save Event";
        cancelButton.style.display = "none";
    }

    cancelButton.addEventListener("click", resetForm);

    // Load events on page opening
    await loadEvents();

});
