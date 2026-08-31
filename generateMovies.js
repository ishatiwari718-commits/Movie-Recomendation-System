const fs = require("fs");
const fetch = require("node-fetch");

const API_KEY = "c2ceb9076873226d95d00d2d3156016b";
const TOTAL_PAGES = 50; // 5 pages × 20 movies = 100 movies approx

async function generateMoviesJSON() {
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

    for (let page = 1; page <= TOTAL_PAGES; page++) {
      const res = await fetch(
        `https://api.themoviedb.org/3/movie/popular?api_key=${API_KEY}&page=${page}`
      );
      const data = await res.json();

      const movies = data.results.map(movie => {
        let category = "Other";
        if (movie.genre_ids && movie.genre_ids.length > 0) {
          category = genreMap[movie.genre_ids[0]] || "Other";
        }
        return {
          title: movie.title,
          category,
          image: movie.poster_path
            ? `https://image.tmdb.org/t/p/w500${movie.poster_path}`
            : "https://via.placeholder.com/500x750?text=No+Image"
        };
      });

      allMovies = allMovies.concat(movies);
    }

    fs.writeFileSync("public/movies.json", JSON.stringify(allMovies, null, 2));
    console.log(`movies.json generated successfully! Total movies: ${allMovies.length}`);
  } catch (err) {
    console.error("Error generating movies.json:", err);
  }
}

generateMoviesJSON();