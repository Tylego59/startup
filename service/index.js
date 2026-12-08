// Initialize Google Gemini
const { GoogleGenAI } = require('@google/genai');
const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY }) : null;

const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const express = require('express');
const uuid = require('uuid');
const DB = require('./database.js');
const app = express();
const{peerProxy} = require('./peerProxy.js');

const authCookieName = 'token';

// Must default to port 4000 for Startup Service
const port = process.argv.length > 2 ? process.argv[2] : 4000;

app.use(express.json());
app.use(cookieParser());
app.use(express.static('public'));

const apiRouter = express.Router();
app.use('/api', apiRouter);

// Return 503 if MongoDB is temporarily unavailable
apiRouter.use((_req, res, next) => {
  if (!DB.isDbConnected()) {
    return res.status(503).send({ msg: 'Database temporarily unavailable. Please try again shortly.' });
  }
  next();
});

// Register new user
apiRouter.post('/auth/create', async (req, res) => {
  const { username, email, password } = req.body;

  if (!username || !email || !password) {
    return res.status(400).send({ msg: 'Username, email, and password are required' });
  }

  if (await DB.getUserByUsername(username)) {
    return res.status(409).send({ msg: 'Username already taken' });
  }
  if (await DB.getUserByEmail(email)) {
    return res.status(409).send({ msg: 'Email already registered' });
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = {
    username: username.trim(),
    usernameLower: username.trim().toLowerCase(),
    email: email.trim().toLowerCase(),
    password: passwordHash,
    token: uuid.v4(),
  };
  await DB.addUser(user);

  setAuthCookie(res, user.token);
  res.send({ username: user.username, email: user.email });
});

// Login existing user via username + password
apiRouter.post('/auth/login', async (req, res) => {
  const { username, password } = req.body;

  if (!username || !password) {
    return res.status(400).send({ msg: 'Username and password are required' });
  }

  const user = await DB.getUserByUsername(username);

  if (user && (await bcrypt.compare(password, user.password))) {
    const token = uuid.v4();
    await DB.updateUserToken(user.username, token);
    setAuthCookie(res, token);
    return res.send({ username: user.username, email: user.email });
  }
  res.status(401).send({ msg: 'Invalid username or Password' });
});

// Logout user
apiRouter.delete('/auth/logout', async (req, res) => {
  const user = await DB.getUserByToken(req.cookies[authCookieName]);
  if (user) {
    await DB.updateUserToken(user.username, null);
  }
  res.clearCookie(authCookieName);
  res.status(204).end();
});

// Auth middleware for protected routes
const verifyAuth = async (req, res, next) => {
  const user = await DB.getUserByToken(req.cookies[authCookieName]);
  if (user) {
    req.user = user;
    next();
  } else {
    res.status(401).send({ msg: 'Unauthorized' });
  }
};

// Generate a date idea from quiz answers and save it to MongoDB
apiRouter.post('/quiz/recommend', verifyAuth, async (req, res) => {
  const { answers } = req.body;
  const userIdeas = await DB.getIdeasByOwner(req.user.username);
  const userExistingTitles = userIdeas.map((i) => i.title);

  let generatedIdea = null;

  // 1. Try Gemini first so ideas are unique every time
  if (ai) {
    const prompt = `Suggest a creative, specific date idea based on these preferences:
      - Vibe: ${answers?.vibe || 'Any'}
      - Budget: ${answers?.budget || 'Any'}
      - Setting: ${answers?.setting || 'Any'}
      - Time of day: ${answers?.timeOfDay || 'Any'}
      ${userExistingTitles.length ? `Avoid repeating any of these previously generated ideas: ${userExistingTitles.join(', ')}.` : ''}

      Return ONLY valid JSON with these exact keys:
      {
        "title": "Short catchy date title",
        "description": "2-3 sentence description of what to do",
        "estimatedCost": "e.g. Free ($0) or Cheap ($5-$15)",
        "proTip": "One helpful insider tip to make the date extra memorable"
      }`;

    const candidateModels = ['gemini-3.5-flash-lite', 'gemini-4-hydrogen', 'gemini-3.8-flash'];

    for (const modelName of candidateModels) {
      try {
        const response = await ai.models.generateContent({
          model: modelName,
          contents: prompt,
          config: {
            responseMimeType: 'application/json',
            temperature: 1.0,
          },
        });

        const parsed = JSON.parse(response.text);
        if (parsed.title && parsed.description) {
          generatedIdea = {
            title: parsed.title,
            description: parsed.description,
            estimatedCost: parsed.estimatedCost || answers?.budget || 'Varies',
            proTip: parsed.proTip || '',
          };
          break;
        }
      } catch (err) {
        console.error(`Gemini (${modelName}) failed:`, err.message);
      }
    }
  }

  // 2. Fallback to set ideas if Gemini fails
  if (!generatedIdea) {
    const DATE_IDEAS = [
      {
        title: 'Canyon Stargazing & Hot Cocoa',
        description: 'Grab hot chocolate or milkshakes, pack warm blankets, and drive up the canyon to stargaze.',
        estimatedCost: 'Free ($0)',
        proTip: 'Download a constellation app before heading out of cell range!',
        budget: 'Free ($0)',
        vibe: 'Cozy & Chill',
        setting: 'Outdoors',
      },
      {
        title: 'Pottery Painting & Local Tacos',
        description: 'Paint mugs or plates together at a local studio, then grab street tacos nearby.',
        estimatedCost: 'Something Nice ($20-$40)',
        proTip: 'Paint a mug for each other as a surprise reveal at the end.',
        budget: 'Something Nice ($20-$40)',
        vibe: 'Creative & Artsy',
        setting: 'Indoors',
      },
      {
        title: 'Thrift Store Outfit Challenge',
        description: 'Set a $10 limit and pick out a funny or stylish outfit for each other to wear to get ice cream.',
        estimatedCost: 'Cheap ($5-$15)',
        proTip: 'Take photos in the dressing room before revealing the final picks.',
        budget: 'Cheap ($5-$15)',
        vibe: 'Competitive & Games',
        setting: 'Indoors',
      },
      {
        title: 'Sunset Hike & Picnic',
        description: 'Pack sandwiches and fruit for an easy evening trail overlooking the valley.',
        estimatedCost: 'Cheap ($5-$15)',
        proTip: 'Bring a headlamp or flashlight for the walk back down after dusk.',
        budget: 'Cheap ($5-$15)',
        vibe: 'Active & Adventurous',
        setting: 'Outdoors',
      },
      {
        title: 'Homemade 3-Course Tasting Night',
        description: 'Pick three fun appetizers or desserts to cook and rate together from scratch.',
        estimatedCost: 'Something Nice ($20-$40)',
        proTip: 'Put on a restaurant playlist and make a printed menu.',
        budget: 'Something Nice ($20-$40)',
        vibe: 'Foodie & Sweet Treats',
        setting: 'Indoors',
      },
    ];

    const normalizedExisting = userExistingTitles.map((t) => t.trim().toLowerCase());
    const unseenIdeas = DATE_IDEAS.filter(
      (idea) => !normalizedExisting.includes(idea.title.trim().toLowerCase())
    );
    const pool = unseenIdeas.length > 0 ? unseenIdeas : DATE_IDEAS;

    const matching = pool
      .map((idea) => {
        let score = 0;
        if (idea.budget === answers?.budget) score += 3;
        if (idea.vibe === answers?.vibe) score += 2;
        if (idea.setting === answers?.setting || answers?.setting === 'Either works!') score += 1;
        return { ...idea, score };
      })
      .sort((a, b) => b.score - a.score);

    const topScore = matching[0].score;
    const topMatches = matching.filter((m) => m.score === topScore);
    generatedIdea = topMatches[Math.floor(Math.random() * topMatches.length)];
  }

  const newIdea = {
    id: uuid.v4(),
    owner: req.user.username,
    title: generatedIdea.title.trim(),
    description: generatedIdea.description,
    estimatedCost: generatedIdea.estimatedCost,
    proTip: generatedIdea.proTip,
  };

  const alreadySaved = await DB.findUserIdeaByTitle(req.user.username, newIdea.title);
  if (!alreadySaved) {
    await DB.addIdea(newIdea);
  }

  res.send(newIdea);
});

// Get saved ideas for the logged-in user
apiRouter.get('/ideas', verifyAuth, async (req, res) => {
  const ideas = await DB.getIdeasByOwner(req.user.username);
  res.send(ideas);
});

// Save a date idea from a community review
apiRouter.post('/ideas', verifyAuth, async (req, res) => {
  const { title, description, estimatedCost, proTip } = req.body;

  if (!title || !title.trim()) {
    return res.status(400).send({ msg: 'Title is required' });
  }

  const alreadySaved = await DB.findUserIdeaByTitle(req.user.username, title);
  if (alreadySaved) {
    return res.status(409).send({ msg: 'Idea already saved!' });
  }

  const newIdea = {
    id: uuid.v4(),
    owner: req.user.username,
    title: title.trim(),
    description: description || '',
    estimatedCost: estimatedCost || 'Varies',
    proTip: proTip || '',
  };

  await DB.addIdea(newIdea);
  res.send(newIdea);
});

// Delete a saved idea by id
apiRouter.delete('/ideas/:id', verifyAuth, async (req, res) => {
  await DB.deleteIdea(req.params.id, req.user.username);
  const ideas = await DB.getIdeasByOwner(req.user.username);
  res.send(ideas);
});

// Get all community reviews
apiRouter.get('/reviews', verifyAuth, async (_req, res) => {
  const reviews = await DB.getAllReviews();
  res.send(reviews);
});

// Create a new review
apiRouter.post('/reviews', verifyAuth, async (req, res) => {
  const { ideaTitle, description, estimatedCost, proTip, rating, comment } = req.body;
  const newReview = {
    id: uuid.v4(),
    author: req.user.username,
    ideaTitle,
    description: description || '',
    estimatedCost: estimatedCost || '',
    proTip: proTip || '',
    rating: Number(rating),
    comment,
    likes: [],
    dislikes: [],
  };
  await DB.addReview(newReview);
  const reviews = await DB.getAllReviews();
  wsServer.broadcast({
    type: 'reveiwAdded',
    author: req.user.username,
    ideaTitle,
    rating: Number(rating),
    reviews,
  });
  res.send(reviews);
});

// Toggle like / dislike on a review
apiRouter.post('/reviews/:id/vote', verifyAuth, async (req, res) => {
  const { type } = req.body;
  const review = await DB.getReviewById(req.params.id);

  if (!review) {
    return res.status(404).send({ msg: 'Review not found' });
  }

  let likes = review.likes || [];
  let dislikes = review.dislikes || [];

  const username = req.user.username;
  const alreadyLiked = likes.includes(username);
  const alreadyDisliked = dislikes.includes(username);

  likes = likes.filter((u) => u !== username);
  dislikes = dislikes.filter((u) => u !== username);

  if (type === 'like' && !alreadyLiked) {
    likes.push(username);
  } else if (type === 'dislike' && !alreadyDisliked) {
    dislikes.push(username);
  }

  await DB.updateReviewVotes(req.params.id, likes, dislikes);
  const reviews = await DB.getAllReviews();
  wsServer.broadcast({
    type: 'reviewVoted',
    author: req.user.username,
    ideaTitle: review.ideaTitle,
    voteType: type,
    reviews,
  });
  res.send(reviews);
});

app.use((err, _req, res, _next) => {
  res.status(500).send({ type: err.name, message: err.message });
});

app.use((_req, res) => {
  res.sendFile('index.html', { root: 'public' });
});

function setAuthCookie(res, authToken) {
  res.cookie(authCookieName, authToken, {
    secure: process.env.NODE_ENV === 'production',
    httpOnly: true,
    sameSite: 'strict',
  });
}

app.listen(port, () => {
  console.log(`Startup service listening on port ${port}`);
});

const httpService = app.listen(port, () => {
  console.log(`Startup service listening on port ${port}`);
});

const wsServer = peerProxy(httpService);