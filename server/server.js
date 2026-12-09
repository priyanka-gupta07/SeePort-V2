
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

// Check whether SeePort's backend is running
app.get("/api/health", (req, res) => {
  res.json({
    status: "online",
    application: "SeePort"
  });
});

// Fetch trending movies from TMDB
app.get("/api/movies/trending", async (req, res) => {
  try {
    const response = await fetch(
      "https://api.themoviedb.org/3/trending/movie/day",
      {
        headers: {
          Authorization: `Bearer ${process.env.TMDB_ACCESS_TOKEN}`,
          accept: "application/json"
        }
      }
    );

    if (!response.ok) {
      return res.status(response.status).json({
        error: "TMDB request failed"
      });
    }

    const data = await response.json();
    res.json(data);

  } catch (error) {
    console.error("TMDB error:", error.message);
    res.status(500).json({
      error: "Unable to fetch movies"
    });
  }
});

// Fetch videos (trailers) for a specific movie
app.get("/api/movies/:id/videos", async (req, res) => {
  try {
    const movieId = req.params.id;

    const response = await fetch(
      `https://api.themoviedb.org/3/movie/${movieId}/videos`,
      {
        headers: {
          Authorization: `Bearer ${process.env.TMDB_ACCESS_TOKEN}`,
          accept: "application/json"
        }
      }
    );

    if (!response.ok) {
      return res.status(response.status).json({
        error: "Could not fetch movie videos"
      });
    }

    const data = await response.json();

    const trailer = data.results.find(video =>
      video.site === "YouTube" &&
      video.type === "Trailer" &&
      video.official === true
    );

    res.json({
      trailer: trailer || null
    });

  } catch (error) {
    console.error("Trailer error:", error.message);

    res.status(500).json({
      error: "Unable to fetch trailer"
    });
  }
});

app.listen(PORT, () => {
  console.log(`SeePort backend running at http://localhost:${PORT}`);
});
