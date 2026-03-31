# 🍳 COOKLINK

A full-stack recipe discovery and grocery planning web app built with Node.js, Express, and PostgreSQL.

Search for any dish, watch curated YouTube recipe videos, and save ingredients to a personal grocery list — all in one place.

![Node.js](https://img.shields.io/badge/Node.js-339933?style=flat&logo=nodedotjs&logoColor=white)
![Express](https://img.shields.io/badge/Express-000000?style=flat&logo=express&logoColor=white)
![PostgreSQL](https://img.shields.io/badge/PostgreSQL-4169E1?style=flat&logo=postgresql&logoColor=white)
![JavaScript](https://img.shields.io/badge/JavaScript-F7DF1E?style=flat&logo=javascript&logoColor=black)

---

## Features

- **Recipe Search** — Search any dish and get embedded YouTube video guides instantly
- **Grocery List** — Save dishes with their ingredients to your personal grocery list
- **User Accounts** — Secure registration and login with hashed passwords (bcrypt) and session-based auth
- **Save & Delete Dishes** — Manage your saved dishes anytime from the grocery page
- **Responsive UI** — Clean, mobile-friendly interface

---

## Tech Stack

| Layer          | Technology                        |
|----------------|-----------------------------------|
| Frontend       | HTML, CSS, JavaScript             |
| Backend        | Node.js, Express.js               |
| Database       | PostgreSQL                        |
| Authentication | express-session, bcrypt           |
| API            | YouTube Data API v3               |

---

## Project Structure

```
cooklink/
├── server.js                # Express server & API routes
├── db/
│   └── pool.js              # PostgreSQL connection pool
├── public/
│   ├── index.html           # Home page with recipe search
│   ├── login.html           # Login page
│   ├── register.html        # Registration page
│   ├── grocery.html         # Grocery list manager
│   ├── search.html          # YouTube search results
│   ├── about.html           # About page & team info
│   ├── css/
│   │   └── style.css        # Main stylesheet
│   └── js/
│       └── script.js        # Client-side logic
├── .env.example             # Environment variable template
├── .gitignore
├── package.json
└── README.md
```

---

## Getting Started

### Prerequisites

- [Node.js](https://nodejs.org/) (v18+)
- [PostgreSQL](https://www.postgresql.org/) installed and running
- A [YouTube Data API key](https://console.cloud.google.com/)

### 1. Clone the Repository

```bash
git clone https://github.com/CSC317-F25/group-project-Cooklink.git
cd cooklink
```

### 2. Install Dependencies

```bash
npm install
```

### 3. Set Up the Database

Connect to PostgreSQL and create the database:

```bash
psql -U your_username
```

Then run:

```sql
CREATE DATABASE cooklink;
\c cooklink

CREATE TABLE users (
  id SERIAL PRIMARY KEY,
  email VARCHAR(255) UNIQUE NOT NULL,
  password TEXT NOT NULL
);

CREATE TABLE dishes (
  dish_id SERIAL PRIMARY KEY,
  user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
  dish_name VARCHAR(255) NOT NULL
);

CREATE TABLE ingredients (
  ingredient_id SERIAL PRIMARY KEY,
  dish_id INTEGER REFERENCES dishes(dish_id) ON DELETE CASCADE,
  item_name VARCHAR(255) NOT NULL
);
```

Type `\q` to exit psql.

### 4. Configure Environment Variables

Copy the example file and fill in your values:

```bash
cp .env.example .env
```

Edit `.env`:

```
DB_USER=your_postgres_username
DB_PASSWORD=your_postgres_password
DB_HOST=localhost
DB_PORT=5432
DB_DATABASE=cooklink

SESSION_SECRET=any_random_secret_string

YOUTUBE_API_KEY=your_youtube_api_key
```

### 5. Start the Server

```bash
npm start
```

Or with auto-reload during development:

```bash
npm run dev
```

The app will be running at **http://localhost:3000**.

---

## API Routes

| Method   | Route                      | Description                  | Auth Required |
|----------|----------------------------|------------------------------|---------------|
| `POST`   | `/register`                | Create a new user account    | No            |
| `POST`   | `/login`                   | Log in and create a session  | No            |
| `POST`   | `/logout`                  | Destroy session and log out  | No            |
| `GET`    | `/api/dishes`              | Get all saved dishes         | Yes           |
| `POST`   | `/api/dishes`              | Save a dish with ingredients | Yes           |
| `DELETE` | `/api/dishes/:dishName`    | Delete a saved dish          | Yes           |
| `GET`    | `/api/search?q=query`      | Search YouTube for recipes   | No            |

---

## Team

Built by **Wavy FC** for CSC 317 at San Francisco State University.

- **Khushvi Amit Patel**
- **Param Charnanand**
- **Arya Varia**

---

## License

This project was built for educational purposes as part of CSC 317 coursework at SFSU.

