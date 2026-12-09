
const API_BASE = "http://localhost:5000";
const TMDB_IMAGE = "https://image.tmdb.org/t/p/original";

let trailerPlayer = null;

function loadYouTubeAPI(callback) {
  if (window.YT && window.YT.Player) {
    callback();
    return;
  }

  window.onYouTubeIframeAPIReady = callback;

  if (!document.getElementById("youtube-api")) {
    const script = document.createElement("script");
    script.id = "youtube-api";
    script.src = "https://www.youtube.com/iframe_api";
    document.head.appendChild(script);
  }
}

// Hero elements
const heroVideo = document.getElementById("heroVideo");
const heroTitle = document.getElementById("heroTitle");
const heroDescription = document.getElementById("heroDescription");
const heroMetadata = document.getElementById("heroMetadata");

const muteButton = document.getElementById("muteVideo");
const pauseButton = document.getElementById("pauseVideo");
const saveButton = document.getElementById("savePick");

// Genre reference
const genres = {
  28: "Action",
  12: "Adventure",
  16: "Animation",
  18: "Drama",
  27: "Horror",
  35: "Comedy",
  53: "Thriller",
  878: "Sci-Fi",
  9648: "Mystery",
  10749: "Romance",
  14: "Fantasy",
  80: "Crime",
  99: "Documentary"
};

// Load a real movie from TMDB
async function loadChoiceOfDay() {
  try {
    const response = await fetch(`${API_BASE}/api/movies/trending`);

    if (!response.ok) {
      throw new Error("Could not retrieve TMDB movies");
    }

    const data = await response.json();
    const movie = data.results?.[0];

    if (!movie) {
      throw new Error("No movies returned by TMDB");
    }

    heroTitle.textContent = movie.title;
    heroDescription.textContent =
      movie.overview || "Discover this title on SeePort.";

    heroMetadata.replaceChildren();

    movie.genre_ids?.slice(0, 3).forEach(id => {
      if (genres[id]) {
        const tag = document.createElement("span");
        tag.textContent = genres[id];
        heroMetadata.appendChild(tag);
      }
    });

    // Load the movie's official YouTube trailer
    if (heroVideo) {
      const trailerResponse = await fetch(
        `${API_BASE}/api/movies/${movie.id}/videos`
      );

      const trailerData = await trailerResponse.json();

      const trailer = trailerData.trailer;

      if (trailer) {
        const hero = document.querySelector(".hero");

        heroVideo.pause();
        heroVideo.style.display = "none";

        let trailerFrame = document.getElementById("heroTrailer");

        if (!trailerFrame) {
          trailerFrame = document.createElement("iframe");
          trailerFrame.id = "heroTrailer";
          trailerFrame.title = "Movie trailer";
          trailerFrame.allow =
            "autoplay; encrypted-media; picture-in-picture";
          trailerFrame.allowFullscreen = true;
          trailerFrame.style.width = "100%";
          trailerFrame.style.height = "100%";
          trailerFrame.style.position = "absolute";
          trailerFrame.style.inset = "0";
          trailerFrame.style.border = "0";

          hero.prepend(trailerFrame);
        }

        trailerFrame.src =
          `https://www.youtube.com/embed/${trailer.key}?autoplay=1&mute=1&loop=1&playlist=${trailer.key}&controls=0&playsinline=1&enablejsapi=1&rel=0`;

        loadYouTubeAPI(() => {
          trailerPlayer = new YT.Player("heroTrailer", {
            events: {
              onReady: (event) => {
                event.target.mute();
                event.target.playVideo();
              }
            }
          });
        });
      } else {
        heroVideo.poster = `${TMDB_IMAGE}${movie.backdrop_path}`;
      }
    }

    console.log("Choice of the Day loaded:", movie.title);

  } catch (error) {
    console.error("Choice of the Day error:", error);
    heroTitle.textContent = "SeePort";
    heroDescription.textContent =
      "We couldn't load today's pick. Please try again.";
  }
}

// Video controls
if (heroVideo) {
  heroVideo.muted = true;

  muteButton?.addEventListener("click", () => {
  if (!trailerPlayer) return;

  if (trailerPlayer.isMuted()) {
    trailerPlayer.unMute();
    muteButton.innerHTML = "⌁";
  } else {
    trailerPlayer.mute();
    muteButton.innerHTML = "⌁<small>×</small>";
  }
});

  pauseButton?.addEventListener("click", () => {
  if (!trailerPlayer) return;

  const state = trailerPlayer.getPlayerState();

  if (state === YT.PlayerState.PLAYING) {
    trailerPlayer.pauseVideo();
    pauseButton.textContent = "▶";
  } else {
    trailerPlayer.playVideo();
    pauseButton.textContent = "Ⅱ";
  }
});
}

// Save button
saveButton?.addEventListener("click", () => {
  const saved = saveButton.getAttribute("aria-pressed") === "true";
  saveButton.setAttribute("aria-pressed", String(!saved));
});

// Explore title
document.getElementById("exploreTitle")?.addEventListener("click", () => {
  alert("Title details will be connected next.");
});

// Recently watched scrolling
document.querySelector(".row-next")?.addEventListener("click", () => {
  document.querySelector(".recent-row")?.scrollBy({
    left: 340,
    behavior: "smooth"
  });
});

// Search placeholder
document.getElementById("searchInput")?.addEventListener("keydown", event => {
  if (event.key === "Enter" && event.currentTarget.value.trim()) {
    alert("Search will be connected next.");
  }
});

// Start SeePort
loadChoiceOfDay();
