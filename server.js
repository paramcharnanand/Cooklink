require("dotenv").config();


const express = require("express");
const session = require("express-session");
const bcrypt = require("bcrypt");
const path = require("path");
const pool = require("./db/pool"); // keep this path if your db file is db/pool.js

const app = express();
const PORT = process.env.PORT || 3000;

// ==========================
// MIDDLEWARE
// ==========================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    secret: process.env.SESSION_SECRET || "cooklink-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
    },
  })
);

// ==========================
// DEFAULT ROUTE → LOGIN FIRST
// ==========================
app.get("/", (req, res) => {
  res.sendFile(path.join(__dirname, "public", "login.html"));
});

// ==========================
// STATIC FILES
// ==========================
app.use(express.static(path.join(__dirname, "public")));

// ==========================
// AUTH MIDDLEWARE
// ==========================
function isAuthenticated(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({ success: false, error: "Not logged in" });
  }
  next();
}

// ==========================
// LOGIN
// ==========================
app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const result = await pool.query("SELECT * FROM users WHERE email = $1", [
      email,
    ]);

    if (result.rows.length === 0) {
      return res.json({ success: false, message: "Invalid email" });
    }

    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password);

    if (!valid) {
      return res.json({ success: false, message: "Wrong password" });
    }

    req.session.userId = user.id;
    console.log("Session userId =", user.id);

    return res.json({
      success: true,
      redirect: "/index.html",
    });
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    return res.json({ success: false, message: "Server error" });
  }
});

// ==========================
// REGISTER
// ==========================
app.post("/register", async (req, res) => {
  const { email, password } = req.body;

  try {
    const hash = await bcrypt.hash(password, 10);

    await pool.query("INSERT INTO users (email, password) VALUES ($1, $2)", [
      email,
      hash,
    ]);

    return res.json({ success: true, message: "Account created" });
  } catch (err) {
    console.error("REGISTER ERROR:", err);
    return res.json({ success: false, message: "Server error" });
  }
});

// ==========================
// SAVE / UPDATE DISH
// ==========================
app.post("/api/dishes", isAuthenticated, async (req, res) => {
  const { dishName, currentIngredients } = req.body;
  const userId = req.session.userId;

  if (!dishName || !Array.isArray(currentIngredients) || currentIngredients.length === 0) {
    return res.status(400).json({ success: false, message: "Invalid input" });
  }

  const client = await pool.connect();

  try {
    await client.query("BEGIN");

    const existing = await client.query(
      "SELECT dish_id FROM dishes WHERE user_id = $1 AND dish_name = $2",
      [userId, dishName]
    );

    let dishId;

    if (existing.rows.length > 0) {
      dishId = existing.rows[0].dish_id;
      await client.query("DELETE FROM ingredients WHERE dish_id = $1", [dishId]);
    } else {
      const inserted = await client.query(
        "INSERT INTO dishes (user_id, dish_name) VALUES ($1, $2) RETURNING dish_id",
        [userId, dishName]
      );
      dishId = inserted.rows[0].dish_id;
    }

    for (const item of currentIngredients) {
      await client.query(
        "INSERT INTO ingredients (dish_id, item_name) VALUES ($1, $2)",
        [dishId, item]
      );
    }

    await client.query("COMMIT");
    return res.json({ success: true, message: "Dish saved" });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error("SAVE DISH ERROR:", err);
    return res.status(500).json({ success: false, message: "Failed to save dish" });
  } finally {
    client.release();
  }
});

// ==========================
// GET DISHES
// ==========================
app.get("/api/dishes", isAuthenticated, async (req, res) => {
  const userId = req.session.userId;

  try {
    const dishes = await pool.query(
      "SELECT dish_id, dish_name FROM dishes WHERE user_id = $1 ORDER BY dish_id DESC",
      [userId]
    );

    const result = {};

    for (const dish of dishes.rows) {
      const items = await pool.query(
        "SELECT item_name FROM ingredients WHERE dish_id = $1",
        [dish.dish_id]
      );
      result[dish.dish_name] = items.rows.map((i) => i.item_name);
    }

    return res.json({ success: true, dishes: result });
  } catch (err) {
    console.error("FETCH DISHES ERROR:", err);
    return res.status(500).json({ success: false, message: "Error loading dishes" });
  }
});

// ==========================
// DELETE DISH
// ==========================
app.delete("/api/dishes/:dishName", isAuthenticated, async (req, res) => {
  const { dishName } = req.params;
  const userId = req.session.userId;

  try {
    await pool.query("DELETE FROM dishes WHERE user_id = $1 AND dish_name = $2", [
      userId,
      dishName,
    ]);

    return res.json({ success: true, message: "Dish deleted" });
  } catch (err) {
    console.error("DELETE DISH ERROR:", err);
    return res.status(500).json({ success: false, message: "Delete failed" });
  }
});

// ==========================
// YOUTUBE SEARCH (EMBEDDABLE VIDEO)
// ==========================
app.get("/api/youtube-search", async (req, res) => {
  try {
    const query = req.query.q?.trim();
    if (!query) {
      return res.status(400).json({
        success: false,
        message: "Missing search query",
      });
    }

    const apiKey = process.env.YOUTUBE_API_KEY;
    if (!apiKey) {
      return res.status(500).json({
        success: false,
        message: "YouTube API key not found",
      });
    }

    const searchQuery = `${query} recipe`;

    const ytUrl =
      `https://www.googleapis.com/youtube/v3/search` +
      `?part=snippet&type=video&maxResults=6` + // ⭐ multiple results
      `&q=${encodeURIComponent(searchQuery)}` +
      `&key=${apiKey}`;

    const ytRes = await fetch(ytUrl);
    const ytData = await ytRes.json();

    if (!ytData.items || ytData.items.length === 0) {
      return res.json({
        success: true,
        videos: [],
      });
    }

    // Map results into clean objects
    const videos = ytData.items.map((item) => ({
      videoId: item.id.videoId,
      title: item.snippet.title,
      thumbnail: item.snippet.thumbnails.medium.url,
    }));

    res.json({
      success: true,
      videos,
    });
  } catch (err) {
    console.error("YouTube search error:", err);
    res.status(500).json({ success: false });
  }
});


// ==========================
// START SERVER (ALWAYS LAST)
// ==========================
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
