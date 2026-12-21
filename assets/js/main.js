
/* ==========================================
   1. KONFIGURASI SUPABASE
========================================== */

const SUPABASE_CONFIG = {
    url: "https://ecvhxquuhrqnpkrfnhbo.supabase.co",
    anonKey: "sb_publishable_BzsP3bo3qt2iB-YmQQpIYA_Q-p2f2HY"
};

let supabaseClient = null;
let localMessages = [];

if (window.supabase) {
    try {
        supabaseClient = window.supabase.createClient(
            SUPABASE_CONFIG.url,
            SUPABASE_CONFIG.anonKey
        );
        console.log("Supabase berhasil terhubung.");
    } catch (error) {
        console.error("Supabase gagal dijalankan:", error);
    }
} else {
    console.error("Library Supabase belum dimuat.");
}

/* ==========================================
   2. MENJALANKAN WEBSITE
========================================== */

document.addEventListener("DOMContentLoaded", function () {

    /* ======================================
       3. DARK MODE / LIGHT MODE
    ====================================== */

    const themeToggle = document.getElementById("theme-toggle");
    const themeIcon = document.getElementById("theme-icon");
    const rootElement = document.documentElement;

    function applyTheme(theme) {
        if (theme === "dark") {
            rootElement.setAttribute("data-theme", "dark");

            if (themeIcon) {
                themeIcon.className = "fa-solid fa-sun";
            }
        } else {
            rootElement.removeAttribute("data-theme");

            if (themeIcon) {
                themeIcon.className = "fa-solid fa-moon";
            }
        }

        if (themeToggle) {
            themeToggle.setAttribute(
                "aria-label",
                theme === "dark"
                    ? "Beralih ke mode terang"
                    : "Beralih ke mode gelap"
            );
        }
    }

    const savedTheme = localStorage.getItem("eksis_theme");

    const systemPrefersDark =
        window.matchMedia &&
        window.matchMedia("(prefers-color-scheme: dark)").matches;

    applyTheme(savedTheme || (systemPrefersDark ? "dark" : "light"));

    if (themeToggle) {
        themeToggle.addEventListener("click", function () {
            const isDark =
                rootElement.getAttribute("data-theme") === "dark";

            const nextTheme = isDark ? "light" : "dark";

            applyTheme(nextTheme);
            localStorage.setItem("eksis_theme", nextTheme);
        });
    }

    /* ======================================
       4. MENU HAMBURGER
    ====================================== */

    const mobileToggle = document.getElementById("mobile-toggle");
    const navLinks = document.getElementById("nav-links");

    if (mobileToggle && navLinks) {
        mobileToggle.addEventListener("click", function () {
            const isOpen = navLinks.classList.toggle("open");

            mobileToggle.setAttribute(
                "aria-expanded",
                String(isOpen)
            );
        });

        navLinks.querySelectorAll("a").forEach(function (link) {
            link.addEventListener("click", function () {
                navLinks.classList.remove("open");
                mobileToggle.setAttribute("aria-expanded", "false");
            });
        });
    }

    /* ======================================
       5. PENGHITUNG KARAKTER
    ====================================== */

    const messageTextarea = document.getElementById("message");
    const charCounter = document.getElementById("char-count");

    if (messageTextarea && charCounter) {
        function updateCounter() {
            charCounter.textContent =
                `${messageTextarea.value.length} / 1000`;
        }

        messageTextarea.addEventListener("input", updateCounter);
        updateCounter();
    }

    /* ======================================
       6. FUNGSI KEAMANAN
    ====================================== */

    function escapeHTML(value) {
        return String(value ?? "")
            .replace(/&/g, "&amp;")
            .replace(/</g, "&lt;")
            .replace(/>/g, "&gt;")
            .replace(/"/g, "&quot;")
            .replace(/'/g, "&#039;");
    }

    function formatDate(dateString) {
        const date = new Date(dateString);

        if (isNaN(date.getTime())) {
            return "Baru saja";
        }

        return date.toLocaleString("id-ID", {
            day: "2-digit",
            month: "short",
            year: "numeric",
            hour: "2-digit",
            minute: "2-digit"
        });
    }

    /* ======================================
       7. ELEMEN PESAN TERBARU
    ====================================== */

    const messageListContainer =
        document.getElementById("message-list");

    /* ======================================
       8. MENAMPILKAN PESAN
    ====================================== */

    function renderMessages(items) {
        if (!messageListContainer) return;

        if (!items || items.length === 0) {
            messageListContainer.innerHTML = `
                <div class="empty-message">
                    <p>Belum ada pesan dari pengunjung.</p>
                    <span>
                        Jadilah orang pertama yang meninggalkan pesan!
                    </span>
                </div>
            `;
            return;
        }

        messageListContainer.innerHTML = items.map(function (msg) {
            const initial = (msg.name || "?")
                .trim()
                .charAt(0)
                .toUpperCase();

            return `
                <article class="message-card">

                    <div class="message-header">

                        <div class="message-user">

                            <div class="message-avatar">
                                ${escapeHTML(initial)}
                            </div>

                            <div>
                                <h3>${escapeHTML(msg.name)}</h3>
                                <span>Pengunjung Portfolio</span>
                            </div>

                        </div>

                        <time>
                            ${escapeHTML(formatDate(msg.created_at))}
                        </time>

                    </div>

                    <p class="message-content">
                        ${escapeHTML(msg.message).replace(/\n/g, "<br>")}
                    </p>

                </article>
            `;
        }).join("");
    }

    /* ======================================
       9. MENGAMBIL 5 PESAN TERBARU
    ====================================== */

    async function loadMessages() {
        if (!messageListContainer) return;

        messageListContainer.innerHTML =
            "<p>Memuat pesan terbaru...</p>";

        if (!supabaseClient) {
            messageListContainer.innerHTML = `
                <p>
                    Koneksi database belum tersedia.
                    Silakan periksa konfigurasi Supabase.
                </p>
            `;
            return;
        }

        try {
            const { data, error } = await supabaseClient
                .from("messages")
                .select("id, name, message, created_at")
                .order("created_at", { ascending: false })
                .limit(5);

            if (error) {
                throw error;
            }

            renderMessages(data);

            console.log("Pesan terbaru berhasil dimuat:", data);

        } catch (error) {
            console.error("Gagal mengambil pesan:", error);

            messageListContainer.innerHTML = `
                <div class="empty-message">
                    <p>Pesan belum dapat dimuat.</p>
                    <span>Silakan periksa koneksi database Supabase.</span>
                </div>
            `;
        }
    }

    // Memuat pesan ketika halaman dibuka
    loadMessages();

    /* ======================================
       10. ELEMEN FORM KONTAK
    ====================================== */

    const contactForm = document.getElementById("contact-form");
    const alertBox = document.getElementById("contact-alert");
    const alertText = document.getElementById("contact-alert-text");
    const closeAlertBtn = document.getElementById("close-alert");
    const submitBtn = document.getElementById("submit-btn");

    /* ======================================
       11. NOTIFIKASI
    ====================================== */

    function showAlert(message, type = "success") {
        if (!alertBox || !alertText) {
            alert(type === "error" ? "Error: " + message : message);
            return;
        }

        alertText.textContent = message;
        alertBox.style.display = "flex";

        if (type === "error") {
            alertBox.style.background = "#fce7ef";
            alertBox.style.color = "#9f315b";
        } else {
            alertBox.style.background = "var(--surface)";
            alertBox.style.color = "var(--text)";
        }
    }

    if (closeAlertBtn && alertBox) {
        closeAlertBtn.addEventListener("click", function () {
            alertBox.style.display = "none";
        });
    }

    /* ======================================
       12. MENGIRIM PESAN KE SUPABASE
    ====================================== */

    if (contactForm) {
        contactForm.addEventListener("submit", async function (event) {

            // Mencegah halaman reload dan URL berubah
            event.preventDefault();

            const nameInput = document.getElementById("name");
            const emailInput = document.getElementById("email");
            const msgInput = document.getElementById("message");

            const name = nameInput?.value.trim() || "";
            const email = emailInput?.value.trim() || "";
            const message = msgInput?.value.trim() || "";

            // Validasi nama
            if (name.length < 2) {
                showAlert("Nama minimal 2 karakter.", "error");
                nameInput?.focus();
                return;
            }

            // Validasi email
            const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

            if (!emailRegex.test(email)) {
                showAlert("Format email tidak valid.", "error");
                emailInput?.focus();
                return;
            }

            // Validasi pesan
            if (message.length < 5 || message.length > 1000) {
                showAlert(
                    "Pesan harus terdiri dari 5 sampai 1000 karakter.",
                    "error"
                );
                msgInput?.focus();
                return;
            }

            // Pastikan database tersedia
            if (!supabaseClient) {
                showAlert(
                    "Koneksi database belum tersedia. Coba periksa Supabase.",
                    "error"
                );
                return;
            }

            // Nonaktifkan tombol selama proses pengiriman
            if (submitBtn) {
                submitBtn.disabled = true;
                submitBtn.textContent = "Mengirim Pesan...";
            }

            try {
                const { error } = await supabaseClient
                    .from("messages")
                    .insert([
                        {
                            name: name,
                            email: email,
                            message: message
                        }
                    ]);

                if (error) {
                    throw error;
                }

                showAlert(
                    `Terima kasih, ${name}! Pesan berhasil dikirim.`
                );

                // Kosongkan formulir
                contactForm.reset();

                if (charCounter) {
                    charCounter.textContent = "0 / 1000";
                }

                // Ambil kembali pesan terbaru
                await loadMessages();

                // Arahkan ke bagian pesan terbaru
                if (messageListContainer) {
                    messageListContainer.scrollIntoView({
                        behavior: "smooth",
                        block: "start"
                    });
                }

            } catch (error) {
                console.error("Gagal mengirim pesan:", error);

                showAlert(
                    "Pesan gagal dikirim. Periksa koneksi atau izin database.",
                    "error"
                );

            } finally {
                if (submitBtn) {
                    submitBtn.disabled = false;
                    submitBtn.textContent = "Kirim Pesan";
                }
            }

        });
    }

});
