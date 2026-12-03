// Initialize Google Gemini
const {GoogleGenAI} = require('@google/genai');
const ai = process.env.GEMINI_API_KEY ? new GoogleGenAI({apiKey: process.env.GEMINI_API_KEY}) : null;

const cookieParser = require('cookie-parser');
const bcrypt = require('bcryptjs');
const express = require('express');
const uuid = require('uuid');
const app = express();

const authCookieName = 'token';
let users = [];
let savedIdeas = [];
let reviews = [];

// Must default to port 4000 for Startup Service
const port = process.argv.length > 2 ? process.argv[2] : 4000;

app.use(express.json());
app.use(cookieParser());
app.use(express.static('public'));

const apiRouter = express.Router();
app.use('/api', apiRouter);

// Register new user
apiRouter.post('/auth/create', async (req, res) => {
  const {username, email, password} = req.body;
  
  if (!username || !email || !password) {
    return res.status(400).send({msg: 'Username, email, and password are required'})
  }

  const normalizedUser = username.trim().toLowerCase();
  const normalizedEmail = email.trim().toLowerCase();

  if (users.find((u) => u.username.toLowerCase() === normalizedUser)){
    return res.status(409).send({msg: 'Username already taken'});
  }
  if (users.find((u) => u.email.toLowerCase() === normalizedEmail)){
    return res.status(409).send({msg: 'Email already registered'})
  }

  const passwordHash = await bcrypt.hash(password, 10);
  const user = {
    username: username.trim(),
    email: normalizedEmail,
    password: passwordHash,
    token: uuid.v4(),
  };
  users.push(user);

  setAuthCookie(res, user.token);
  res.send({username: user.username, email: user.email});
});

// Login existing user via username + password
apiRouter.post('/auth/login', async (req, res) => {
  const {username, password} = req.body;

  if (!username || !password){
    return res.status(400).send({msg: 'Username and password are required'});
  }

  const user = users.find(
    (u) => u.username.toLowerCase() === username.trim().toLowerCase()
  );
  
  if (user && (await bcrypt.compare(req.body.password, user.password))) {
    user.token = uuid.v4();
    setAuthCookie(res, user.token);
    return res.send({username: user.username, email: user.email});
  }
  res.status(401).send({ msg: 'Invalid username or Password' });
});

// Logout user
apiRouter.delete('/auth/logout', async (req, res) => {
  const user = await findUser('token', req.cookies[authCookieName]);
  if (user) {
    delete user.token;
  }
  res.clearCookie(authCookieName);
  res.status(204).end();
});

// Auth middleware for protected routes
const verifyAuth = async (req, res, next) => {
  const user = await findUser('token', req.cookies[authCookieName]);
  if (user) {
    req.user = user;
    next();
  } else {
    res.status(401).send({ msg: 'Unauthorized' });
  }
};

// Generate a date idea from quiz answers and save it to savedIdeas
apiRouter.post('/quiz/recommend', verifyAuth, async (req, res) => {
  const {answers} = req.body;
  const userExistingTitles = savedIdeas
    .filter((i) => i.owner === req.user.username)
    .map((i) => i.title);
  
  let generatedIdea = null;

  //1. Try Gemini first so ideas are unique every time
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
          break; // Stop trying once a model succeeds
        }
      } catch (err) {
        console.error(`Gemini (${modelName}) failed:`, err.message);
      }
    }
  }

  //2. Fallback to set ideas if Gemini fails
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

    const matching = pool.map((idea) => {
      let score = 0;
      if (idea.budget === answers?.budget) score += 3;
      if (idea.vibe === answers?.vibe) score += 2;
      if (idea.setting === answers?.setting || answers?.setting === 'Either works!') score += 1;
      return { ...idea, score };
    }).sort((a, b) => b.score - a.score);

    // Pick randomly among the top matches so "Generate Another" still varies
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

  const alreadySaved = savedIdeas.some(
    (idea) =>
      idea.owner === req.user.username &&
      idea.title.trim().toLowerCase() === newIdea.title.toLowerCase()
  );

  if (!alreadySaved) {
    savedIdeas.unshift(newIdea);
  }

  res.send(newIdea);
});

// Protected application endpoints (replace localStorage state)
apiRouter.get('/ideas', verifyAuth, (req, res) => {
  res.send(savedIdeas.filter((idea) => idea.owner === req.user.username));
});

apiRouter.post('/ideas', verifyAuth, (req, res) => {
  const {title, description, estimatedCost, proTip} = req.body;

  if (!title || !title.trim()){
    return res.status(400).send({msg: 'Title is required'});
  }

  const normalizedTitle = title.trim().toLowerCase();
  const alreadySaved = savedIdeas.some(
    (idea) =>
      idea.owner === req.user.username && idea.title.trim().toLowerCase() === normalizedTitle
  );

  if (alreadySaved){
    return res.status(409).send({msg: 'Idea already saved!'});
  }

  const newIdea = {
    id: uuid.v4(),
    owner: req.user.username,
    title: title.trim(),
    description: description || '',
    estimatedCost: estimatedCost || 'Varies',
    proTip: proTip || '',
  };

  savedIdeas.unshift(newIdea);
  res.send(newIdea);
});

//Delete a saved idea by id
apiRouter.delete('/ideas/:id', verifyAuth, (req, res) => {
  savedIdeas = savedIdeas.filter(
    (idea) => !(idea.id === req.params.id && idea.owner === req.user.username)
  );
  res.send(savedIdeas.filter((idea) => idea.owner === req.user.username));
});

apiRouter.get('/reviews', verifyAuth, (_req, res) => {
  res.send(reviews);
});

apiRouter.post('/reviews', verifyAuth, (req, res) => {
  const {ideaTitle, description, estimatedCost, proTip, rating, comment} = req.body;
  const newReview = {
    id: uuid.v4(),
    author: req.user.username,
    ideaTitle,
    description: description || '',
    estimatedCost: estimatedCost || '',
    proTip: proTip || '',
    rating,
    comment,
    likes: [],
    dislikes: [],
  };
  reviews.unshift(newReview);
  res.send(reviews);
});

apiRouter.post('/reviews/:id/vote', verifyAuth, (req, res) => {
  const {type} = req.body; // 'like' or 'dislike'
  const review = reviews.find((r) => r.id === req.params.id);

  if(!review){
    return res.status(404).send({msg: 'Review not found'});
  }

  review.likes = review.likes || [];
  review.dislikes = review.dislikes || [];

  const username = req.user.username;
  const alreadyLiked = review.likes.includes(username);
  const alreadyDisliked = review.dislikes.includes(username);

  review.likes = review.likes.filter((u) => u !== username);
  review.dislikes = review.dislikes.filter((u) => u !== username);

  if (type === 'like' && !alreadyLiked){
    review.likes.push(username);
  } else if (type === 'dislike' && !alreadyDisliked){
    review.dislikes.push(username);
  }

  res.send(reviews);
})

app.use((err, _req, res, _next) => {
  res.status(500).send({ type: err.name, message: err.message });
});

app.use((_req, res) => {
  res.sendFile('index.html', { root: 'public' });
});

async function createUser(email, password) {
  const passwordHash = await bcrypt.hash(password, 10);
  const user = {
    email,
    password: passwordHash,
    token: uuid.v4(),
  };
  users.push(user);
  return user;
}

async function findUser(field, value) {
  if (!value) return null;
  return users.find((u) => u[field] === value);
}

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