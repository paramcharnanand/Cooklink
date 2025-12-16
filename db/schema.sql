-- Drop tables if they already exist (safe reset)
DROP TABLE IF EXISTS ingredients;
DROP TABLE IF EXISTS dishes;
DROP TABLE IF EXISTS users;

-- Users table
CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email TEXT UNIQUE NOT NULL,
  password TEXT NOT NULL
);

-- Dishes table
CREATE TABLE dishes (
  dish_id SERIAL PRIMARY KEY,
  user_id INTEGER NOT NULL,
  dish_name TEXT NOT NULL,
  FOREIGN KEY (user_id) REFERENCES users(id) ON DELETE CASCADE
);

-- Ingredients table
CREATE TABLE ingredients (
  ingredient_id SERIAL PRIMARY KEY,
  dish_id INTEGER NOT NULL,
  item_name TEXT NOT NULL,
  FOREIGN KEY (dish_id) REFERENCES dishes(dish_id) ON DELETE CASCADE
);