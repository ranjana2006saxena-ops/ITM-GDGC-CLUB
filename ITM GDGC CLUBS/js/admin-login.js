
document.addEventListener("DOMContentLoaded", async () => {

    const loginForm = document.getElementById("login-form");
    const loginButton = document.getElementById("login-button");
    const message = document.getElementById("login-message");

    // Check Supabase connection
    if (!window.supabase || !supabaseClient) {
        message.textContent = "Supabase connection failed. Please check your configuration.";
        message.style.color = "red";
        return;
    }

    // Check whether an existing session belongs to an admin
    async function verifyAdmin(user) {
        const { data, error } = await supabaseClient
            .from("admins")
            .select("role")
            .eq("user_id", user.id)
            .maybeSingle();

        if (error || !data) {
            await supabaseClient.auth.signOut();
            return false;
        }

        return data.role === "super_admin";
    }

    // Check existing login
    const { data: sessionData } =
        await supabaseClient.auth.getSession();

    if (sessionData.session) {
        const isAdmin = await verifyAdmin(sessionData.session.user);

        if (isAdmin) {
            window.location.href = "admin-dashboard.html";
            return;
        }
    }

    // Login form
    loginForm.addEventListener("submit", async (event) => {

        event.preventDefault();

        const email = document.getElementById("email").value.trim();
        const password = document.getElementById("password").value;

        loginButton.disabled = true;
        loginButton.textContent = "Verifying...";
        message.textContent = "";

        try {

            // Authenticate with Supabase
            const { data, error } = await supabaseClient.auth
                .signInWithPassword({
                    email: email,
                    password: password
                });

            if (error) {
                throw error;
            }

            // Verify Super Admin permission
            const isAdmin = await verifyAdmin(data.user);

            if (!isAdmin) {
                message.textContent =
                    "Access denied. This account is not authorised.";

                message.style.color = "red";
                return;
            }

            message.textContent = "Login successful!";
            message.style.color = "green";

            // Open admin dashboard
            window.location.href = "admin-dashboard.html";

        } catch (error) {

            message.textContent =
                "Login failed. Please check your email and password.";

            message.style.color = "red";

            console.error("Login error:", error);

        } finally {

            loginButton.disabled = false;
            loginButton.textContent = "Login to Dashboard";

        }

    });

});
