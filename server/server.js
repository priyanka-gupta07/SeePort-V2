
const express = require("express");
const cors = require("cors");
require("dotenv").config();

const app = express();
const PORT = process.env.PORT || 5000;

app.use(cors());
app.use(express.json());

const TMDB_BASE = "https://api.themoviedb.org/3";

async function tmdbFetch(endpoint) {
  const response = await fetch(`${TMDB_BASE}${endpoint}`, {
    headers: {
      Authorization: `Bearer ${process.env.TMDB_ACCESS_TOKEN}`,
      accept: "application/json"
    }
  });

  if (!response.ok) {
    throw new Error(`TMDB request failed: ${response.status}`);
  }

  return response.json();
}

// Backend health check
app.get("/api/health", (req, res) => {
  res.json({
    status: "online",
    application: "SeePort"
  });
});

// Trending movies
app.get("/api/movies/trending", async (req, res) => {
  try {
    const data = await tmdbFetch("/trending/movie/day");
    res.json(data);
  } catch (error) {
    console.error("Trending movies error:", error.message);
    res.status(500).json({ error: "Unable to fetch movies" });
  }
});

// Existing movie trailer endpoint
app.get("/api/movies/:id/videos", async (req, res) => {
  try {
    const data = await tmdbFetch(
      `/movie/${req.params.id}/videos`
    );

    const trailer = data.results.find(video =>
      video.site === "YouTube" &&
      video.type === "Trailer" &&
      video.official === true
    );

    res.json({ trailer: trailer || null });
  } catch (error) {
    console.error("Trailer error:", error.message);
    res.status(500).json({ error: "Unable to fetch trailer" });
  }
});



function classifyCinematicIdentity(data) {
  const description = (data.overview || "").toLowerCase();

  const genres = (data.genres || [])
    .map(genre => genre.name.toLowerCase());

  const identities = {
    fantasy: {
      words: ["magic", "magical", "spell", "wizard", "witch",
        "kingdom", "mythical", "enchantment", "dragon"],
      genres: ["fantasy"]
    },
    scienceFiction: {
      words: ["space", "alien", "galaxy", "future", "robot",
        "artificial intelligence", "time travel", "planet"],
      genres: ["science fiction"]
    },
    horror: {
      words: ["haunted", "ghost", "demon", "possessed",
        "nightmare", "terrifying", "curse", "supernatural"],
      genres: ["horror"]
    },
    thriller: {
      words: ["mystery", "conspiracy", "investigation",
        "murder", "secret", "disappearance", "detective",
        "suspense", "uncover the truth"],
      genres: ["thriller", "crime", "mystery"]
    },
    romance: {
      words: ["love", "romance", "relationship", "heart",
        "fall in love", "wedding", "lovers"],
      genres: ["romance"]
    },
    revenge: {
      words: ["revenge", "betrayal", "vengeance",
        "revengeful", "revenge plot"],
      genres: ["drama"]
    },
    action: {
      words: ["battle", "warrior", "mission", "rescue",
        "fight", "combat", "survive", "assassin"],
      genres: ["action", "war"]
    },
    adventure: {
      words: ["journey", "quest", "expedition", "treasure",
        "exploration", "discover", "adventure"],
      genres: ["adventure"]
    },
    comedy: {
      words: ["hilarious", "funny", "comedy", "chaotic",
        "comical", "mistaken identity"],
      genres: ["comedy"]
    },
    historical: {
      words: ["historical", "ancient", "empire", "royal",
        "dynasty", "king", "queen", "century"],
      genres: ["history"]
    }
  };

  const scores = {};

  for (const [identity, rules] of Object.entries(identities)) {
    let score = 0;

    for (const word of rules.words) {
      if (description.includes(word)) score += 2;
    }

    for (const genre of rules.genres) {
      if (genres.includes(genre)) score += 3;
    }

    scores[identity] = score;
  }

  const ranked = Object.entries(scores)
    .sort((a, b) => b[1] - a[1]);

  const [identity, score] = ranked[0];

  return {
    identity: score >= 2 ? identity : "atmospheric",
    confidence: score >= 2 ? score : 0,
    scores
  };
}


// Complete movie or TV title information
app.get("/api/title/:type/:id", async (req, res) => {
  try {
    const { type, id } = req.params;

    if (!["movie", "tv"].includes(type) || !/^\d+$/.test(id)) {
      return res.status(400).json({
        error: "Invalid title type or ID"
      });
    }

    const data = await tmdbFetch(
      `/${type}/${id}?append_to_response=videos,credits,images,recommendations,similar`
    );

    const trailer = data.videos?.results?.find(video =>
      video.site === "YouTube" &&
      video.type === "Trailer" &&
      video.official === true
    ) || null;

    res.json({
  ...data,
  media_type: type,
  trailer,
  cinematicIdentity: classifyCinematicIdentity(data)
});

  } catch (error) {
    console.error("Title details error:", error.message);
    res.status(500).json({
      error: "Unable to fetch title details"
    });
  }
});

app.listen(PORT, () => {
  console.log(`SeePort backend running at http://localhost:${PORT}`);
});
