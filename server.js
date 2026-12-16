
const express = require("express");
const path = require("path");
const fs = require("fs");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const fetch = require("node-fetch");

const app = express();

const PORT = process.env.PORT || 5000;
const SECRET_KEY = process.env.JWT_SECRET || "local-development-secret";
const API_KEY = process.env.TMDB_API_KEY;

// Middleware
app.use(express.json());
app.use(express.static(path.join(__dirname, "public")));

// -------------------------
// Movies API with fallback
// -------------------------
app.get("/api/movies", async (req, res) => {
  try {
    if (!API_KEY) {
      throw new Error("TMDb API key missing");
    }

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

    for (let page = 1; page <= 5; page++) {
      const response = await fetch(
        `https://api.themoviedb.org/3/movie/popular?api_key=${API_KEY}&page=${page}`
      );

      if (!response.ok) {
        throw new Error("TMDb API request failed");
      }

      const data = await response.json();

      if (!data.results) {
        throw new Error("TMDb returned empty");
      }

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
    console.log("TMDb fetch failed:", err.message);

    const fallbackPath = path.join(
      __dirname,
      "public",
      "movies.json"
    );

    if (fs.existsSync(fallbackPath)) {
      try {
        const fallback = JSON.parse(
          fs.readFileSync(fallbackPath, "utf8")
        );

        return res.json(fallback);
      } catch (error) {
        console.error("Fallback error:", error.message);
      }
    }

    res.status(500).json({
      message: "Movies unavailable"
    });
  }
});

// -------------------------
// Signup API
// -------------------------
app.post("/api/signup", async (req, res) => {
  try {
    const { name, email, password } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({
        message: "All fields required"
      });
    }

    const usersPath = path.join(__dirname, "users.json");

    if (!fs.existsSync(usersPath)) {
      fs.writeFileSync(usersPath, "[]");
    }

    const users = JSON.parse(
      fs.readFileSync(usersPath, "utf8")
    );

    const normalizedEmail = email.toLowerCase().trim();

    if (users.find(user => user.email === normalizedEmail)) {
      return res.status(409).json({
        message: "User already exists"
      });
    }

    const hashedPassword = await bcrypt.hash(password, 10);

    users.push({
      name,
      email: normalizedEmail,
      password: hashedPassword
    });

    fs.writeFileSync(
      usersPath,
      JSON.stringify(users, null, 2)
    );

    res.json({
      message: "Signup successful"
    });

  } catch (err) {
    console.error("Signup error:", err.message);

    res.status(500).json({
      message: "Signup failed"
    });
  }
});

// -------------------------
// Login API
// -------------------------
app.post("/api/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({
        message: "All fields required"
      });
    }

    if (!SECRET_KEY) {
      return res.status(500).json({
        message: "JWT secret missing"
      });
    }

    const usersPath = path.join(__dirname, "users.json");

    if (!fs.existsSync(usersPath)) {
      return res.status(404).json({
        message: "No users yet"
      });
    }

    const users = JSON.parse(
      fs.readFileSync(usersPath, "utf8")
    );

    const normalizedEmail = email.toLowerCase().trim();

    const user = users.find(
      u => u.email === normalizedEmail
    );

    if (!user) {
      return res.status(404).json({
        message: "User not found"
      });
    }

    const isMatch = await bcrypt.compare(
      password,
      user.password
    );

    if (!isMatch) {
      return res.status(401).json({
        message: "Invalid password"
      });
    }

    const token = jwt.sign(
      { email: user.email },
      SECRET_KEY,
      { expiresIn: "1h" }
    );

    res.json({
      message: "Login successful",
      token
    });

  } catch (err) {
    console.error("Login error:", err.message);

    res.status(500).json({
      message: "Login failed"
    });
  }
});

// -------------------------
// Start Server
// -------------------------
app.listen(PORT, "0.0.0.0", () => {
  console.log(`Server running on port ${PORT}`);
});
