-- FULL RESET (FOR DEVELOPMENT)
DROP TABLE IF EXISTS grocery_items CASCADE;
DROP TABLE IF EXISTS ingredients CASCADE;
DROP TABLE IF EXISTS dishes CASCADE;
DROP TABLE IF EXISTS users CASCADE;
-- ======================
-- USERS
-- ======================
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL
);

-- ======================
-- DISHES
-- ======================
CREATE TABLE dishes (
  dish_id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  dish_name TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- ======================
-- INGREDIENTS
-- ======================
CREATE TABLE ingredients (
  ingredient_id SERIAL PRIMARY KEY,
  dish_id INTEGER NOT NULL,
  item_name TEXT NOT NULL,
  FOREIGN KEY (dish_id) REFERENCES dishes(dish_id) ON DELETE CASCADE
);

