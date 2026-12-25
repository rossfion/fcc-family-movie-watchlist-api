import express from "express";
import helmet from "helmet";
import fs from "node:fs";
import crypto from "node:crypto";
import bcrypt from "bcryptjs";
import { signToken } from "./utils/jwt.js";
import { authenticate } from "./middleware/authenticate.js";

const PORT = process.env.PORT || 3000;
const app = express();

app.use(helmet());
app.use(express.json());

// --- Data Helpers ---
const USERS_PATH = new URL("./data/users.json", import.meta.url);
const WATCHLISTS_PATH = new URL("./data/watchlists.json", import.meta.url);

const getUsers = () => {
  const raw = fs.readFileSync(USERS_PATH, "utf-8");
  const parsed = JSON.parse(raw);
  return Array.isArray(parsed) ? parsed : parsed.users;
};

const getWatchlists = () => {
  const raw = fs.readFileSync(WATCHLISTS_PATH, "utf-8");
  return JSON.parse(raw);
};

const saveWatchlists = (data) => {
  fs.writeFileSync(WATCHLISTS_PATH, JSON.stringify(data, null, 2), "utf-8");
};

const canModifyWatchlist = (user, targetUserId) =>
  user.role === "parent" || String(user.id) === String(targetUserId);

// --- Public Routes ---
app.get("/", (req, res) => {
  res.send("Family Movie Watchlist API");
});

app.post("/api/auth/login", async (req, res) => {
  try {
    const { username, password } = req.body;

    if (!username || !password) {
      return res.status(400).json({ error: "Username and password are required." });
    }

    const users = getUsers();
    const user = users.find((u) => u.username === username);

    if (!user) {
      return res.status(401).json({ error: "Invalid username or password." });
    }

    const storedPassword = user.password || user.passwordHash || user._password;
    const isMatch = storedPassword?.startsWith("$2")
      ? await bcrypt.compare(password, storedPassword)
      : password === storedPassword;

    if (!isMatch) {
      return res.status(401).json({ error: "Invalid username or password." });
    }

    const token = signToken({
      id: user.id,
      username: user.username,
      role: user.role,
    });

    return res.status(200).json({ token });
  } catch (err) {
    console.error("Login error:", err);
    return res.status(500).json({ error: "Internal server error." });
  }
});

// --- Protected Watchlist Routes ---
app.use("/api/watchlist", authenticate);

app.get("/api/watchlist/:userId", (req, res) => {
  const { userId } = req.params;
  const data = getWatchlists();
  return res.status(200).json(data[userId] || []);
});

app.post("/api/watchlist/:userId/movies", (req, res) => {
  const { userId } = req.params;

  if (!canModifyWatchlist(req.user, userId)) {
    return res.status(403).json({ error: "Forbidden." });
  }

  const { title, genre, watched = false } = req.body;
  if (!title || !genre) {
    return res.status(400).json({ error: "Title and genre are required." });
  }

  const data = getWatchlists();
  if (!Array.isArray(data[userId])) {
    data[userId] = [];
  }

  const newMovie = {
    id: crypto.randomUUID(),
    title,
    genre,
    watched: Boolean(watched),
  };

  data[userId].push(newMovie);
  saveWatchlists(data);

  return res.status(201).json(newMovie);
});

const updateMovieHandler = (req, res) => {
  const { userId, movieId } = req.params;

  if (!canModifyWatchlist(req.user, userId)) {
    return res.status(403).json({ error: "Forbidden." });
  }

  const data = getWatchlists();
  const userMovies = data[userId];
  if (!Array.isArray(userMovies)) {
    return res.status(404).json({ error: "Watchlist not found." });
  }

  const movieIndex = userMovies.findIndex((m) => String(m.id) === String(movieId));
  if (movieIndex === -1) {
    return res.status(404).json({ error: "Movie not found." });
  }

  const { title, genre, watched } = req.body;
  const current = userMovies[movieIndex];

  userMovies[movieIndex] = {
    ...current,
    ...(title !== undefined && { title }),
    ...(genre !== undefined && { genre }),
    ...(watched !== undefined && { watched: Boolean(watched) }),
  };

  saveWatchlists(data);
  return res.status(200).json(userMovies[movieIndex]);
};

app.patch("/api/watchlist/:userId/movies/:movieId", updateMovieHandler);
app.put("/api/watchlist/:userId/movies/:movieId", updateMovieHandler);

app.delete("/api/watchlist/:userId/movies/:movieId", (req, res) => {
  const { userId, movieId } = req.params;

  if (!canModifyWatchlist(req.user, userId)) {
    return res.status(403).json({ error: "Forbidden." });
  }

  const data = getWatchlists();
  const userMovies = data[userId];
  if (!Array.isArray(userMovies)) {
    return res.status(404).json({ error: "Watchlist not found." });
  }

  const movieIndex = userMovies.findIndex((m) => String(m.id) === String(movieId));
  if (movieIndex === -1) {
    return res.status(404).json({ error: "Movie not found." });
  }

  const [deletedMovie] = userMovies.splice(movieIndex, 1);
  saveWatchlists(data);

  return res.status(200).json(deletedMovie);
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}...`);
});
