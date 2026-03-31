// ==========================
// REQUIRED IMPORTS
// ==========================
const fetch = (...args) =>
  import("node-fetch").then(({ default: fetch }) => fetch(...args));

require("dotenv").config();

const express = require("express");
const session = require("express-session");
const bcrypt = require("bcrypt");
const path = require("path");
const pool = require("./db/pool");

const app = express();
const PORT = process.env.PORT || 3000;

// ==========================
// MIDDLEWARE
// ==========================
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

app.use(
  session({
    name: "cooklink.sid",
    secret: process.env.SESSION_SECRET || "cooklink-secret",
    resave: false,
    saveUninitialized: false,
    cookie: {
      httpOnly: true,
      sameSite: "lax",
    },
  })
);

// Static files
app.use(express.static(path.join(__dirname, "public")));

// ==========================
// AUTH MIDDLEWARE
// ==========================
function isAuthenticated(req, res, next) {
  if (!req.session.userId) {
    return res.status(401).json({
      success: false,
      error: "Not logged in",
    });
  }
  next();
}

// ==========================
// DEFAULT ROUTE
// ==========================
app.get("/", (req, res) => {
  if (req.session.userId) {
    return res.redirect("/index.html");
  }
  res.sendFile(path.join(__dirname, "public", "login.html"));
});

// ==========================
// REGISTER
// ==========================
app.post("/register", async (req, res) => {
  const { email, password } = req.body;

  try {
    const hash = await bcrypt.hash(password, 10);
    await pool.query(
      "INSERT INTO users (email, password) VALUES ($1,$2)",
      [email, hash]
    );

    res.json({ success: true });
  } catch (err) {
    console.error("REGISTER ERROR:", err);
    res.json({ success: false });
  }
});

// ==========================
// LOGIN
// ==========================
app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  try {
    const result = await pool.query(
      "SELECT * FROM users WHERE email=$1",
      [email]
    );

    if (!result.rows.length) {
      return res.json({ success: false });
    }

    const user = result.rows[0];
    const valid = await bcrypt.compare(password, user.password);

    if (!valid) {
      return res.json({ success: false });
    }

    req.session.userId = user.id;
    res.json({ success: true });
  } catch (err) {
    console.error("LOGIN ERROR:", err);
    res.json({ success: false });
  }
});
// ==========================
// LOGOUT
// ==========================
app.post("/logout", (req, res) => {
  req.session.destroy(() => {
    res.clearCookie("cooklink.sid");
    res.json({ success: true });
  });
});

// ==========================
// SAVE DISH
// ==========================
app.post("/api/dishes", isAuthenticated, async (req, res) => {
  const { dishName, currentIngredients } = req.body;
  const userId = req.session.userId;

  const client = await pool.connect();
  try {
    await client.query("BEGIN");

    const existing = await client.query(
      "SELECT dish_id FROM dishes WHERE user_id=$1 AND dish_name=$2",
      [userId, dishName]
    );

    let dishId;

    if (existing.rows.length) {
      dishId = existing.rows[0].dish_id;
      await client.query("DELETE FROM ingredients WHERE dish_id=$1", [dishId]);
    } else {
      const inserted = await client.query(
        "INSERT INTO dishes (user_id, dish_name) VALUES ($1,$2) RETURNING dish_id",
        [userId, dishName]
      );
      dishId = inserted.rows[0].dish_id;
    }

    for (const item of currentIngredients) {
      await client.query(
        "INSERT INTO ingredients (dish_id, item_name) VALUES ($1,$2)",
        [dishId, item]
      );
    }

    await client.query("COMMIT");
    res.json({ success: true });
  } catch (err) {
    await client.query("ROLLBACK");
    console.error(err);
    res.json({ success: false });
  } finally {
    client.release();
  }
});

// ==========================
// DELETE DISH  ✅ REQUIRED
// ==========================
app.delete("/api/dishes/:dishName", isAuthenticated, async (req, res) => {
  const { dishName } = req.params;
  const userId = req.session.userId;

  try {
    await pool.query(
      "DELETE FROM dishes WHERE user_id=$1 AND dish_name=$2",
      [userId, dishName]
    );

    res.json({ success: true });
  } catch (err) {
    console.error("DELETE ERROR:", err);
    res.status(500).json({ success: false });
  }
});

// ==========================
// LOAD DISHES
// ==========================
app.get("/api/dishes", isAuthenticated, async (req, res) => {
  const userId = req.session.userId;

  try {
    const dishes = await pool.query(
      "SELECT dish_id, dish_name FROM dishes WHERE user_id=$1",
      [userId]
    );

    const result = {};

    for (const dish of dishes.rows) {
      const items = await pool.query(
        "SELECT item_name FROM ingredients WHERE dish_id=$1",
        [dish.dish_id]
      );
      result[dish.dish_name] = items.rows.map(i => i.item_name);
    }

    res.json({ success: true, dishes: result });
  } catch (err) {
    console.error(err);
    res.json({ success: false });
  }
});

// ==========================
// SEARCH API (🔥 FIXED)
// ==========================
app.get("/api/search", async (req, res) => {
  const query = req.query.q;
  if (!query) return res.json({ success: true, results: [] });

  try {
    const url =
      "https://www.googleapis.com/youtube/v3/search" +
      "?part=snippet&type=video&maxResults=6" +
      `&q=${encodeURIComponent(query + " recipe")}` +
      `&key=${process.env.YOUTUBE_API_KEY}`;

    const ytRes = await fetch(url);
    const ytData = await ytRes.json();

    const results =
      ytData.items?.map(v => ({
        videoId: v.id.videoId,
        title: v.snippet.title,
      })) || [];

    res.json({ success: true, results });
  } catch (err) {
    console.error("SEARCH ERROR:", err);
    res.status(500).json({ success: false, results: [] });
  }
});

// ==========================
// START SERVER
// ==========================
app.listen(PORT, () => {
  console.log(`🚀 Server running on http://localhost:${PORT}`);
});
