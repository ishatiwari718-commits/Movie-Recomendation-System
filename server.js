const express = require("express");
const path = require("path");
const fs = require("fs");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const fetch = require("node-fetch");

const app = express();
const PORT = 5000;
const SECRET_KEY = "mysecretkey";

// TMDb API Key
const API_KEY = "c2ceb9076873226d95d00d2d3156016b";

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// -------------------------
// Movies API with fallback
// -------------------------
app.get("/api/movies", async (req, res) => {
  try {
    const genreMap = {
      28: "Action",
      10749: "Romance",
      16: "Animation",
      27: "Horror",
      35: "Comedy",
      878: "Sci-Fi",
      18: "Drama"
    };

    let allMovies = [];

    // Try TMDb API (5 pages)
    for (let page = 1; page <= 5; page++) {
      const response = await fetch(
        `https://api.themoviedb.org/3/movie/popular?api_key=${API_KEY}&page=${page}`
      );
      const data = await response.json();

      if (!data.results) throw new Error("TMDb returned empty");

      const movies = data.results.map(movie => ({
        title: movie.title,
        category:
          movie.genre_ids && movie.genre_ids.length > 0
            ? genreMap[movie.genre_ids[0]] || "Other"
            : "Other",
        image: movie.poster_path
          ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
          : "https://via.placeholder.com/200x300?text=No+Image"
      }));

      allMovies = allMovies.concat(movies);
    }

    res.json(allMovies);
  } catch (err) {
    console.log("TMDb fetch failed, using fallback:", err.message);

    // Fallback to local movies.json
    const fallbackPath = path.join(__dirname, "public/movies.json");
    if (fs.existsSync(fallbackPath)) {
      const fallback = JSON.parse(fs.readFileSync(fallbackPath, "utf8"));
      res.json(fallback);
    } else {
      res.json([]);
    }
  }
});

// -------------------------
// Signup API
// -------------------------
app.post("/api/signup", async (req, res) => {
  const { name, email, password } = req.body;
  if (!name || !email || !password)
    return res.json({ message: "All fields required" });

  const usersPath = path.join(__dirname, "users.json");
  if (!fs.existsSync(usersPath)) fs.writeFileSync(usersPath, "[]");

  fs.readFile(usersPath, "utf8", async (err, data) => {
    let users = JSON.parse(data);
    if (users.find(u => u.email === email))
      return res.json({ message: "User already exists" });

    const hashedPassword = await bcrypt.hash(password, 10);
    users.push({ name, email, password: hashedPassword });

    fs.writeFile(usersPath, JSON.stringify(users, null, 2), err => {
      res.json({ message: "Signup successful ✅" });
    });
  });
});

// -------------------------
// Login API
// -------------------------
app.post("/api/login", (req, res) => {
  const { email, password } = req.body;
  if (!email || !password) return res.json({ message: "All fields required" });

  const usersPath = path.join(__dirname, "users.json");
  if (!fs.existsSync(usersPath)) return res.json({ message: "No users yet" });

  fs.readFile(usersPath, "utf8", async (err, data) => {
    let users = JSON.parse(data);
    const user = users.find(u => u.email === email);
    if (!user) return res.json({ message: "User not found" });

    const isMatch = await bcrypt.compare(password, user.password);
    if (!isMatch) return res.json({ message: "Invalid password" });

    const token = jwt.sign({ email: user.email }, SECRET_KEY, { expiresIn: "1h" });
    res.json({ message: "Login successful ✅", token });
  });
});

// -------------------------
// Start Server
// -------------------------
app.listen(PORT, () => {
  console.log(`Server running on http://localhost:${PORT}`);
});