
document.addEventListener("DOMContentLoaded", async () => {

    const logoutButton = document.getElementById("logout-button");

    // Verify Supabase connection
    if (!window.supabase || !supabaseClient) {
        alert("Supabase connection failed.");
        window.location.href = "admin-login.html";
        return;
    }

    try {
        // Check whether a user is logged in
        const { data: sessionData, error: sessionError } =
            await supabaseClient.auth.getSession();

        if (sessionError || !sessionData.session) {
            window.location.href = "admin-login.html";
            return;
        }

        const user = sessionData.session.user;

        // Verify Super Admin permission
        const { data: admin, error: adminError } =
            await supabaseClient
                .from("admins")
                .select("role")
                .eq("user_id", user.id)
                .maybeSingle();

        if (adminError || !admin || admin.role !== "super_admin") {
            await supabaseClient.auth.signOut();
            alert("Access denied. Super Admin permission required.");
            window.location.href = "admin-login.html";
            return;
        }

        console.log("Super Admin verified successfully.");

    } catch (error) {
        console.error("Dashboard authentication error:", error);
        window.location.href = "admin-login.html";
        return;
    }

    // Logout functionality
    logoutButton.addEventListener("click", async () => {

        logoutButton.disabled = true;
        logoutButton.textContent = "Logging out...";

        const { error } = await supabaseClient.auth.signOut();

        if (error) {
            alert("Logout failed. Please try again.");
            logoutButton.disabled = false;
            logoutButton.textContent = "Logout";
            return;
        }

        window.location.href = "admin-login.html";
    });

});
