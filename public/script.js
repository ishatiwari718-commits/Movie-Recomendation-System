// ==============================
// Elements
// ==============================

const movieList = document.querySelector('.movie-list');
const searchInput = document.getElementById('searchInput');
const categoryFilter = document.getElementById('categoryFilter');
const loadMoreBtn = document.getElementById('loadMoreBtn');
const logoutBtn = document.getElementById('logoutBtn');
const themeToggle = document.getElementById('themeToggle');

// ==============================
// Variables
// ==============================

let moviesData = [];
let filteredData = [];
let currentIndex = 0;

const moviesPerLoad = 12;

// ==============================
// Detect environment
// ==============================

const MOVIES_URL = window.location.hostname.includes("localhost")
  ? "/api/movies"      // Node backend
  : "movies.json";     // Static hosting

// ==============================
// Fetch Movies
// ==============================

async function fetchMovies() {

  try {

    const res = await fetch(MOVIES_URL);

    const data = await res.json();

    moviesData = data;

    filteredData = [...moviesData];

    currentIndex = 0;

    if (movieList) {

      movieList.innerHTML = '';

      renderMovies();

    }

  } catch (err) {

    console.error(err);

    if (movieList) {

      movieList.innerHTML =
        '<p style="color:red; text-align:center;">Failed to load movies.</p>';

    }

  }

}

// ==============================
// Render Movies
// ==============================

function renderMovies() {

  if (!filteredData.length) {

    movieList.innerHTML =
      '<p style="color:white; text-align:center;">No movies found.</p>';

    loadMoreBtn.style.display = 'none';

    return;

  }

  const nextMovies =
    filteredData.slice(
      currentIndex,
      currentIndex + moviesPerLoad
    );

  nextMovies.forEach(movie => {

    const card = document.createElement('div');

    card.classList.add('movie');

    // Click → YouTube trailer

    card.addEventListener('click', () => {

      const query =
        encodeURIComponent(
          movie.title + ' trailer'
        );

      window.open(
        `https://www.youtube.com/results?search_query=${query}`,
        '_blank'
      );

    });

    card.innerHTML = `

      <img src="${movie.image}" alt="${movie.title}">

      <h3>${movie.title}</h3>

      <p>${movie.category || ""}</p>

    `;

    movieList.appendChild(card);

  });

  currentIndex += nextMovies.length;

  loadMoreBtn.style.display =
    currentIndex < filteredData.length
      ? 'block'
      : 'none';

}

// ==============================
// Filter Movies
// ==============================

function filterMovies() {

  const searchText =
    searchInput.value.toLowerCase();

  const selectedCategory =
    categoryFilter.value;

  filteredData =
    moviesData.filter(movie => {

      const titleMatch =
        movie.title
          .toLowerCase()
          .includes(searchText);

      const categoryMatch =
        selectedCategory === "All" ||
        movie.category === selectedCategory;

      return titleMatch && categoryMatch;

    });

  currentIndex = 0;

  movieList.innerHTML = '';

  renderMovies();

}

// ==============================
// Logout
// ==============================

if (logoutBtn) {

  logoutBtn.addEventListener('click', () => {

    localStorage.removeItem("token");

    alert("Logged out successfully ✅");

    window.location.href = "login.html";

  });

}

// ==============================
// Dark / Light Mode
// ==============================

if (themeToggle) {

  // Load saved theme

  if (localStorage.getItem("theme") === "dark") {

    document.body.classList.add("dark-mode");

    themeToggle.textContent = "☀️";

  }

  themeToggle.addEventListener("click", () => {

    document.body.classList.toggle("dark-mode");

    if (document.body.classList.contains("dark-mode")) {

      localStorage.setItem("theme", "dark");

      themeToggle.textContent = " Lightmode ☀️";

    } else {

      localStorage.setItem("theme", "light");

      themeToggle.textContent = "Darkmode 🌙";

    }

  });

}

// ==============================
// Events
// ==============================

if (searchInput)
  searchInput.addEventListener('input', filterMovies);

if (categoryFilter)
  categoryFilter.addEventListener('change', filterMovies);

if (loadMoreBtn)
  loadMoreBtn.addEventListener('click', renderMovies);

// ==============================
// Initial Load
// ==============================

fetchMovies();