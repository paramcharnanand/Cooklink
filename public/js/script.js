document.addEventListener("DOMContentLoaded", () => {

  /* =====================================================
     NAVBAR AUTH HANDLER (Account / Logout)
  ===================================================== */
  async function updateNavbar() {
    const authLink = document.getElementById("authLink");
    if (!authLink) return;

    try {
      const res = await fetch("/api/dishes", { credentials: "include" });

      if (res.status === 401) {
        authLink.innerHTML = `<a href="login.html">Account</a>`;
      } else {
        authLink.innerHTML = `<a href="#" id="logoutBtn">Logout</a>`;
        document.getElementById("logoutBtn").addEventListener("click", async () => {
          await fetch("/logout", { method: "POST" });
          window.location.href = "/login.html";
        });
      }
    } catch {
      authLink.innerHTML = `<a href="login.html">Account</a>`;
    }
  }

  updateNavbar();

  /* =====================================================
     LOGIN HANDLER
  ===================================================== */
  const loginForm = document.getElementById("loginForm");

  if (loginForm) {
    loginForm.addEventListener("submit", async (e) => {
      e.preventDefault();

      const email = document.getElementById("email")?.value.trim();
      const password = document.getElementById("password")?.value.trim();
      const errorEl = document.getElementById("loginError");

      if (!email || !password) {
        errorEl.textContent = "Please enter email and password.";
        return;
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
          window.location.href = "/index.html";
        } else {
          errorEl.textContent = data.message || "Login failed";
        }
      } catch {
        errorEl.textContent = "Server error.";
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

      const email = document.getElementById("regEmail")?.value.trim();
      const password = document.getElementById("regPassword")?.value.trim();

      if (!email || !password) {
        alert("Please enter email and password.");
        return;
      }

      try {
        const res = await fetch("/register", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ email, password }),
        });

        const data = await res.json();

        if (data.success) {
          alert("Account created!");
          window.location.href = "/login.html";
        } else {
          alert(data.message || "Registration failed");
        }
      } catch {
        alert("Server error.");
      }
    });
  }

  /* =====================================================
     HOME SEARCH REDIRECT
  ===================================================== */
  const homeSearchForm = document.getElementById("homeSearchForm");

  if (homeSearchForm) {
    homeSearchForm.addEventListener("submit", (e) => {
      e.preventDefault();
      const query = document.getElementById("homeQuery")?.value.trim();
      if (query) {
        window.location.href = `/search.html?q=${encodeURIComponent(query)}`;
      }
    });
  }

  /* =====================================================
     SEARCH PAGE LOGIC (YouTube)
  ===================================================== */
  const resultsGrid = document.getElementById("resultsGrid");
  const heading = document.getElementById("resultsHeading");

  if (resultsGrid && heading) {
    const params = new URLSearchParams(window.location.search);
    const query = params.get("q");

    heading.textContent = query
      ? `Results for "${query}"`
      : "Search Results";

    if (!query) {
      resultsGrid.innerHTML = "<p>No search query.</p>";
      return;
    }

    ffetch(`/api/search?q=${encodeURIComponent(query)}`)
      .then(res => res.json())
      .then(data => {
        if (!data.success || !data.results.length) { {
          resultsGrid.innerHTML = "<p>No results found.</p>";
          return;
        }
      }

        resultsGrid.innerHTML = "";

        data.results.forEach(video => {
          const card = document.createElement("article");
          card.className = "card";
          card.innerHTML = `
            <iframe
              width="100%"
              height="215"
              src="https://www.youtube.com/embed/${video.videoId}"
              frameborder="0"
              allowfullscreen>
            </iframe>
            <h3>${video.title}</h3>
          `;
          resultsGrid.appendChild(card);
        });
      })
      .catch(() => {
        resultsGrid.innerHTML = "<p>Error loading search results.</p>";
      });
  }

  /* =====================================================
     GROCERY LIST – ADD INGREDIENT
  ===================================================== */
  const ingredientContainer = document.getElementById("ingredientContainer");
  const addIngredientBtn = document.getElementById("addIngredientBtn");

  if (addIngredientBtn && ingredientContainer) {
    addIngredientBtn.addEventListener("click", () => {
      const input = document.createElement("input");
      input.className = "ingredient-input grocery-input";
      input.placeholder = "Ingredient";
      ingredientContainer.appendChild(input);
    });
  }

  /* =====================================================
     SAVE DISH
  ===================================================== */
  const saveDishBtn = document.getElementById("saveDishBtn");

  if (saveDishBtn) {
    saveDishBtn.addEventListener("click", async () => {
      const dishName = document.getElementById("dishName")?.value.trim();
      const ingredients = [...document.querySelectorAll(".ingredient-input")]
        .map(i => i.value.trim())
        .filter(Boolean);

      if (!dishName || !ingredients.length) {
        alert("Enter dish name and ingredients.");
        return;
      }

      const res = await fetch("/api/dishes", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        credentials: "include",
        body: JSON.stringify({ dishName, currentIngredients: ingredients }),
      });

      const data = await res.json();
      if (data.success) {
        loadDishes();
      } else {
        alert("Login required.");
      }
    });
  }

  /* =====================================================
     LOAD SAVED DISHES
  ===================================================== */
  async function loadDishes() {
    const savedDiv = document.getElementById("savedDishes");
    if (!savedDiv) return;

    const res = await fetch("/api/dishes", { credentials: "include" });
    const data = await res.json();

    if (!data.success) {
      savedDiv.innerHTML = "<p>No dishes yet.</p>";
      return;
    }

    savedDiv.innerHTML = "";

    Object.entries(data.dishes).forEach(([dish, items]) => {
      const div = document.createElement("div");
      div.className = "saved-card";
      div.innerHTML = `
        <h3>${dish}</h3>
        <ul>${items.map(i => `<li>${i}</li>`).join("")}</ul>
        <button class="deleteBtn" data-dish="${dish}">Delete</button>
      `;
      savedDiv.appendChild(div);
    });

    /* =====================================================
   DELETE DISH (EVENT DELEGATION – FIXED)
===================================================== */
document.addEventListener("click", async (e) => {
  if (!e.target.classList.contains("deleteBtn")) return;

  const dish = e.target.dataset.dish;
  if (!dish) return;

  if (!confirm(`Delete "${dish}"?`)) return;

  try {
    const res = await fetch(`/api/dishes/${encodeURIComponent(dish)}`, {
      method: "DELETE",
      credentials: "include",
    });

    const data = await res.json();

    if (data.success) {
      loadDishes();
    } else {
      alert("Delete failed");
    }
  } catch (err) {
    alert("Server error while deleting");
  }
});

  }

  loadDishes();
});
