
const API_BASE = "http://localhost:5000";
const TMDB_IMAGE = "https://image.tmdb.org/t/p/original";

let trailerPlayer = null;
let currentMovie = null;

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

// Recently watched
const recentRow = document.getElementById("recentRow");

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

// Watch history
const WATCH_HISTORY_KEY = "seeportWatchHistory";

function getWatchHistory() {
  try {
    return JSON.parse(
      localStorage.getItem(WATCH_HISTORY_KEY) || "[]"
    );
  } catch {
    return [];
  }
}

function renderRecentlyWatched() {
  if (!recentRow) return;

  recentRow.querySelectorAll(".recent-card").forEach(card => {
    card.remove();
  });

  const nextButton = recentRow.querySelector(".row-next");

  getWatchHistory().forEach(movie => {
    if (!movie.poster_path) return;

    const card = document.createElement("article");
    card.className = "recent-card";

    const image = document.createElement("img");
    image.src = `${TMDB_IMAGE}${movie.poster_path}`;
    image.alt = movie.title;

    card.appendChild(image);
    recentRow.insertBefore(card, nextButton);
  });
}

function markAsWatched(movie) {
  const history = getWatchHistory().filter(
    item => item.id !== movie.id
  );

  history.unshift({
    id: movie.id,
    title: movie.title,
    poster_path: movie.poster_path,
    media_type: movie.media_type || "movie",
    watchedAt: Date.now()
  });

  localStorage.setItem(
    WATCH_HISTORY_KEY,
    JSON.stringify(history.slice(0, 20))
  );

  renderRecentlyWatched();
}

// Load a real movie from TMDB
async function loadChoiceOfDay() {
  try {
    const response = await fetch(`${API_BASE}/api/movies/trending`);

    if (!response.ok) {
      throw new Error("Could not retrieve TMDB movies");
    }

    const data = await response.json();
    const movie = data.results?.[0];
    currentMovie = movie;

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

// Mark featured movie as watched
document.getElementById("markWatched")?.addEventListener("click", () => {
  if (!currentMovie) return;

  markAsWatched(currentMovie);

  const button = document.getElementById("markWatched");
  button.textContent = "✓ Watched";
});

// Save button
saveButton?.addEventListener("click", () => {
  const saved = saveButton.getAttribute("aria-pressed") === "true";
  saveButton.setAttribute("aria-pressed", String(!saved));
});

// Open featured title details
document.getElementById("exploreTitle")?.addEventListener("click", () => {
  if (!currentMovie) return;

  openTitleDetails(currentMovie.id, "movie");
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


// ========================================
// SEEPORT — TITLE DETAILS EXPERIENCE
// ========================================

const detailsPage = document.getElementById("detailsPage");
const homePage = document.querySelector(".app-shell");
const detailsBackdrop = document.getElementById("detailsBackdrop");

const detailsPoster = document.getElementById("detailsPoster");
const detailsTitle = document.getElementById("detailsTitle");
const detailsType = document.getElementById("detailsType");
const detailsMetadata = document.getElementById("detailsMetadata");
const detailsGenres = document.getElementById("detailsGenres");
const detailsOverview = document.getElementById("detailsOverview");

const detailsTrailer = document.getElementById("detailsTrailer");
const detailsTrailerSection = document.getElementById("detailsTrailerSection");
const detailsCast = document.getElementById("detailsCast");
const detailsRecommendations = document.getElementById("detailsRecommendations");
const detailsDirector = document.getElementById("detailsDirector");

const detailsWatched = document.getElementById("detailsWatched");
const detailsWatchlist = document.getElementById("detailsWatchlist");
const detailsFavourite = document.getElementById("detailsFavourite");

const STORAGE_KEYS = {
  watched: "seeportWatchHistory",
  watchlist: "seeportWatchlist",
  favourites: "seeportFavourites"
};

let activeTitle = null;

function getSavedTitles(key) {
  try {
    return JSON.parse(localStorage.getItem(key) || "[]");
  } catch {
    return [];
  }
}

function isTitleSaved(key, title) {
  return getSavedTitles(key).some(item =>
    item.id === title.id &&
    item.media_type === title.media_type
  );
}

function updateTitleCollection(key, title) {
  const saved = getSavedTitles(key);

  const exists = saved.some(item =>
    item.id === title.id &&
    item.media_type === title.media_type
  );

  const updated = exists
    ? saved.filter(item =>
      !(item.id === title.id &&
        item.media_type === title.media_type)
    )
    : [{
      id: title.id,
      title: title.title || title.name,
      poster_path: title.poster_path,
      media_type: title.media_type || "movie",
      addedAt: Date.now()
    }, ...saved];

  localStorage.setItem(key, JSON.stringify(updated));

  renderRecentlyWatched();
  updateDetailActionButtons();

  return !exists;
}

function updateDetailActionButtons() {
  if (!activeTitle) return;

  const watched = isTitleSaved(
    STORAGE_KEYS.watched,
    activeTitle
  );

  const watchlisted = isTitleSaved(
    STORAGE_KEYS.watchlist,
    activeTitle
  );

  const favourite = isTitleSaved(
    STORAGE_KEYS.favourites,
    activeTitle
  );

  detailsWatched.textContent = watched
    ? "✓ Watched"
    : "✓ Mark as Watched";

  detailsWatchlist.textContent = watchlisted
    ? "✓ In Watchlist"
    : "+ Watchlist";

  detailsFavourite.textContent = favourite
    ? "♥ Favourited"
    : "♡ Favourite";

  detailsWatched.classList.toggle("is-active", watched);
  detailsWatchlist.classList.toggle("is-active", watchlisted);
  detailsFavourite.classList.toggle("is-active", favourite);
}

function showDetailsPage() {
  homePage.querySelector(".hero").hidden = true;
  homePage.querySelector(".recent-section").hidden = true;
  homePage.querySelector(".discover-section").hidden = true;

  detailsPage.hidden = false;

  window.scrollTo({
    top: 0,
    behavior: "instant"
  });
}

function returnHome() {
  detailsPage.hidden = true;

  homePage.querySelector(".hero").hidden = false;
  homePage.querySelector(".recent-section").hidden = false;
  homePage.querySelector(".discover-section").hidden = false;

  window.scrollTo({
    top: 0,
    behavior: "instant"
  });
}

function addMetadata(text) {
  if (!text) return;

  const span = document.createElement("span");
  span.textContent = text;
  detailsMetadata.appendChild(span);
}

function renderDetailsCast(cast) {
  detailsCast.replaceChildren();

  cast.slice(0, 15).forEach(person => {
    const card = document.createElement("article");
    card.className = "details-cast-card";

    const image = document.createElement("img");

    image.src = person.profile_path
      ? `https://image.tmdb.org/t/p/w185${person.profile_path}`
      : "https://placehold.co/145x185/182234/c1c9d5?text=No+Photo";

    image.alt = person.name;
    image.loading = "lazy";

    const name = document.createElement("h3");
    name.textContent = person.name;

    const character = document.createElement("p");
    character.textContent = person.character || "Cast";

    card.append(image, name, character);
    detailsCast.appendChild(card);
  });
}

function renderDetailsRecommendations(titles) {
  detailsRecommendations.replaceChildren();

  titles.slice(0, 12).forEach(title => {
    if (!title.poster_path) return;

    const card = document.createElement("article");
    card.className = "details-recommendation-card";

    const image = document.createElement("img");
    image.src =
      `https://image.tmdb.org/t/p/w342${title.poster_path}`;

    image.alt = title.title || title.name;
    image.loading = "lazy";

    const name = document.createElement("h3");
    name.textContent = title.title || title.name;

    const year = document.createElement("p");
    year.textContent =
      (title.release_date || title.first_air_date || "")
        .slice(0, 4);

    card.append(image, name, year);

    card.addEventListener("click", () => {
      openTitleDetails(
        title.id,
        title.media_type || activeTitle.media_type
      );
    });

    detailsRecommendations.appendChild(card);
  });
}


const cinematicTransition = document.getElementById("cinematicTransition");
const transitionTitle = document.getElementById("transitionTitle");
const transitionEyebrow = document.getElementById("transitionEyebrow");
const skipTransition = document.getElementById("skipTransition");

let transitionTimer = null;


function getTransitionTheme(data) {
  const title = (data.title || data.name || "").toLowerCase();
  const companies = (data.production_companies || [])
    .map(company => company.name.toLowerCase());

  if (
    title.includes("avengers") ||
    title.includes("iron man") ||
    title.includes("thor") ||
    title.includes("captain america") ||
    companies.some(name => name.includes("marvel studios"))
  ) return "marvel";

  if (
    title.includes("harry potter") ||
    title.includes("fantastic beasts")
  ) return "wizarding";

  if (title.includes("star wars")) return "star-wars";

  if (title.includes("legally blonde")) return "pink";

  if (title.includes("the glory")) return "glory";

  return "default";
}


const TRANSITION_CONFIG = {
  thriller: {
    effect: "scan",
    duration: 2200
  },
  action: {
    effect: "impact",
    duration: 1700
  },
  fantasy: {
    effect: "particles",
    duration: 2400
  },
  scienceFiction: {
    effect: "hologram",
    duration: 2200
  },
  horror: {
    effect: "flicker",
    duration: 2300
  },
  romance: {
    effect: "bloom",
    duration: 2200
  },
  revenge: {
    effect: "embers",
    duration: 2200
  },
  adventure: {
    effect: "sweep",
    duration: 2000
  },
  comedy: {
    effect: "playful",
    duration: 1700
  },
  historical: {
    effect: "archive",
    duration: 2300
  },
  atmospheric: {
    effect: "cinematic",
    duration: 2000
  }
};

function playTitleTransition(title, identity, onComplete) {
  clearTimeout(transitionTimer);

  const config =
    TRANSITION_CONFIG[identity] ||
    TRANSITION_CONFIG.atmospheric;

  transitionTitle.textContent = title;
  transitionEyebrow.textContent = "OPENING";

  cinematicTransition.className =
    `cinematic-transition active effect-${config.effect}`;

  let completed = false;

  function finish() {
    if (completed) return;
    completed = true;

    clearTimeout(transitionTimer);
    cinematicTransition.classList.remove("active");

    onComplete();
  }

  skipTransition.onclick = finish;

  transitionTimer = setTimeout(finish, config.duration);
}


async function openTitleDetails(id, mediaType = "movie") {
  try {
    detailsTitle.textContent = "Loading...";
    detailsOverview.textContent = "Gathering the story...";
    detailsCast.replaceChildren();
    detailsRecommendations.replaceChildren();
    detailsTrailer.replaceChildren();

    const response = await fetch(
      `${API_BASE}/api/title/${mediaType}/${id}`
    );

    if (!response.ok) {
      throw new Error("Could not load title details");
    }

    const data = await response.json();
    playTitleTransition(
      data.title || data.name,
      data.cinematicIdentity?.identity || "atmospheric",
      showDetailsPage
    );

    activeTitle = {
      ...data,
      media_type: mediaType,
      title: data.title || data.name
    };

    detailsTitle.textContent = data.title || data.name;
    detailsType.textContent =
      mediaType === "tv" ? "TV SERIES" : "MOVIE";

    detailsOverview.textContent =
      data.overview || "No synopsis available.";

    detailsPoster.src = data.poster_path
      ? `https://image.tmdb.org/t/p/w500${data.poster_path}`
      : "https://placehold.co/500x750/182234/c1c9d5?text=No+Poster";

    detailsPoster.alt = data.title || data.name;

    detailsBackdrop.style.backgroundImage = data.backdrop_path
      ? `url("https://image.tmdb.org/t/p/original${data.backdrop_path}")`
      : "none";

    detailsMetadata.replaceChildren();

    const releaseDate = data.release_date || data.first_air_date;

    addMetadata(releaseDate?.slice(0, 4));
    addMetadata(
      data.runtime
        ? `${data.runtime} min`
        : data.episode_run_time?.[0]
          ? `${data.episode_run_time[0]} min / episode`
          : null
    );

    addMetadata(
      data.vote_average
        ? `★ ${data.vote_average.toFixed(1)} / 10`
        : null
    );

    addMetadata(data.adult ? "18+" : null);

    detailsGenres.replaceChildren();

    data.genres?.forEach(genre => {
      const tag = document.createElement("span");
      tag.textContent = genre.name;
      detailsGenres.appendChild(tag);
    });

    // Trailer
    if (data.trailer) {
      const iframe = document.createElement("iframe");

      iframe.src =
        `https://www.youtube.com/embed/${data.trailer.key}?rel=0`;

      iframe.title = `${data.title || data.name} trailer`;
      iframe.allow =
        "accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share";
      iframe.allowFullscreen = true;

      detailsTrailer.appendChild(iframe);
      detailsTrailerSection.hidden = false;
    } else {
      detailsTrailerSection.hidden = true;
    }

    // Cast and crew
    renderDetailsCast(data.credits?.cast || []);

    // Display director / creator beside the cast
    const director = data.credits?.crew?.find(
      person => person.job === "Director"
    );

    const creatorNames = data.created_by
      ?.map(person => person.name)
      .join(", ");

    detailsDirector.textContent = director
      ? `Directed by ${director.name}`
      : creatorNames
        ? `Created by ${creatorNames}`
        : "";

    // Recommendations
    const recommendations =
      data.recommendations?.results?.length
        ? data.recommendations.results
        : data.similar?.results || [];

    renderDetailsRecommendations(recommendations);

    updateDetailActionButtons();

  } catch (error) {
    console.error("Details page error:", error);
    detailsTitle.textContent = "Unable to load this title";
    detailsOverview.textContent =
      "Please check your backend connection and try again.";
  }
}

// Details page controls

document.getElementById("backToHome")?.addEventListener(
  "click",
  returnHome
);

detailsWatched?.addEventListener("click", () => {
  if (activeTitle) {
    updateTitleCollection(STORAGE_KEYS.watched, activeTitle);
  }
});

detailsWatchlist?.addEventListener("click", () => {
  if (activeTitle) {
    updateTitleCollection(STORAGE_KEYS.watchlist, activeTitle);
  }
});

detailsFavourite?.addEventListener("click", () => {
  if (activeTitle) {
    updateTitleCollection(STORAGE_KEYS.favourites, activeTitle);
  }
});

// Start SeePort
renderRecentlyWatched();
loadChoiceOfDay();
