/* =====================================================
   GLOBAL HELPERS
===================================================== */

// Simple banner alert (you can replace later with a toast)
function showMessage(msg, type = "info") {
  console.log(`[${type.toUpperCase()}] ${msg}`);
  alert(msg);
}

/* =====================================================
   LOGIN HANDLER
===================================================== */

const loginForm = document.getElementById("loginForm");

if (loginForm) {
  loginForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("email").value.trim();
    const password = document.getElementById("password").value.trim();

    if (!email || !password) {
      return showMessage("Please enter both email and password.", "error");
    }

    try {
      const res = await fetch("/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();

      if (data.success) {
        window.location.href = data.redirect;
      } else {
        showMessage(data.message, "error");
      }
    } catch (err) {
      showMessage("Login failed. Please try again.", "error");
    }
  });
}

/* =====================================================
   REGISTER HANDLER
===================================================== */

const registerForm = document.getElementById("registerForm");

if (registerForm) {
  registerForm.addEventListener("submit", async (e) => {
    e.preventDefault();

    const email = document.getElementById("regEmail").value.trim();
    const password = document.getElementById("regPassword").value.trim();

    if (!email || !password) {
      return showMessage("Please provide email + password.", "error");
    }

    try {
      const res = await fetch("/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password }),
      });

      const data = await res.json();
      showMessage(data.message);

      if (data.success) {
        window.location.href = "login.html";
      }
    } catch (err) {
      showMessage("Registration failed. Try again.", "error");
    }
  });
}

/* =====================================================
   HOME SEARCH HANDLER (index.html)
   - redirects to search.html?q=YOUR_QUERY
===================================================== */

const homeSearchForm = document.getElementById("homeSearchForm");

if (homeSearchForm) {
  homeSearchForm.addEventListener("submit", (e) => {
    e.preventDefault();
    const q = document.getElementById("homeQuery")?.value.trim();

    if (!q) return showMessage("Type something to search.", "error");

    // Redirect to search page with query string
    window.location.href = `search.html?q=${encodeURIComponent(q)}`;
  });
}

/* =====================================================
   SEARCH PAGE HANDLER (search.html)
   - reads ?q=...
   - calls backend /api/youtube-search?q=...
   - embeds video using videoId
===================================================== */

async function loadSearchPage() {
  const resultsHeading = document.getElementById("resultsHeading");
  const grid = document.getElementById("resultsGrid");

  if (!resultsHeading || !grid) return;

  const params = new URLSearchParams(window.location.search);
  const query = (params.get("q") || "").trim();

  if (!query) {
    resultsHeading.textContent = "Search Results";
    return;
  }

  resultsHeading.textContent = `Results for: ${query}`;
  grid.innerHTML = `<article class="card" style="grid-column:1/-1;text-align:center;">Loading...</article>`;

  try {
    const res = await fetch(`/api/youtube-search?q=${encodeURIComponent(query)}`);
    const data = await res.json();

    if (!data.success || !data.videos || data.videos.length === 0) {
      grid.innerHTML = `
        <article class="card" style="grid-column:1/-1;text-align:center;">
          No recipe videos found for "${query}". Try another dish.
        </article>
      `;
      return;
    }

    // Clear loading
    grid.innerHTML = "";

    data.videos.forEach((video) => {
      const embedUrl = `https://www.youtube.com/embed/${video.videoId}`;

      const card = document.createElement("article");
      card.className = "card";

      card.innerHTML = `
        <iframe
          width="100%"
          height="220"
          src="${embedUrl}"
          title="${video.title}"
          frameborder="0"
          allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
          allowfullscreen
        ></iframe>

        <p style="margin-top:10px;font-weight:600;">
          ${video.title}
        </p>

        <a href="https://www.youtube.com/watch?v=${video.videoId}" target="_blank">
          Open on YouTube
        </a>
      `;

      grid.appendChild(card);
    });

  } catch (err) {
    console.error(err);
    grid.innerHTML = `
      <article class="card" style="grid-column:1/-1;text-align:center;">
        Error loading videos.
      </article>
    `;
  }
}


/* =====================================================
   LOAD SAVED DISHES
===================================================== */

async function loadDishes() {
  const savedDiv = document.getElementById("savedDishes");
  if (!savedDiv) return; // Not on grocery page

  try {
    const res = await fetch("/api/dishes", {
      method: "GET",
      credentials: "include",
    });

    const data = await res.json();

    if (!data.success) {
      savedDiv.innerHTML = "<p>No dishes saved yet.</p>";
      return;
    }

    const dishes = data.dishes;
    savedDiv.innerHTML = "";

    const dishNames = Object.keys(dishes);
    if (dishNames.length === 0) {
      savedDiv.innerHTML = "<p>No dishes saved yet.</p>";
      return;
    }

    dishNames.forEach((dish) => {
      const card = document.createElement("div");
      card.classList.add("saved-card");

      const listItems = dishes[dish].map((i) => `<li>${i}</li>`).join("");

      card.innerHTML = `
        <h3>${dish}</h3>
        <ul>${listItems}</ul>
        <button class="deleteBtn btn btn-outline" data-dish="${dish}" type="button">Delete</button>
      `;

      savedDiv.appendChild(card);
    });

    attachDeleteListeners();
  } catch (err) {
    showMessage("Unable to load dishes.", "error");
  }
}

/* =====================================================
   DELETE DISH HANDLER
===================================================== */

function attachDeleteListeners() {
  const deleteButtons = document.querySelectorAll(".deleteBtn");

  deleteButtons.forEach((btn) => {
    btn.addEventListener("click", async () => {
      const name = btn.dataset.dish;
      if (!confirm(`Delete "${name}"?`)) return;

      try {
        const res = await fetch(`/api/dishes/${encodeURIComponent(name)}`, {
          method: "DELETE",
          credentials: "include",
        });

        const data = await res.json();
        showMessage(data.message);

        loadDishes();
      } catch (err) {
        showMessage("Failed to delete dish.", "error");
      }
    });
  });
}

/* =====================================================
   INITIAL LOAD
===================================================== */

document.addEventListener("DOMContentLoaded", () => {
  loadDishes();
  loadSearchPage();
});
