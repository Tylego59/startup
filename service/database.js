const { MongoClient } = require('mongodb');
const config = require('./dbConfig.json');

const url = `mongodb+srv://${config.userName}:${config.password}@${config.hostname}`;
const client = new MongoClient(url);
const db = client.db('startup');

const userCollection = db.collection('user');
const ideaCollection = db.collection('idea');
const reviewCollection = db.collection('review');

//Verify connection on startup
(async function testConnection(){
    try{
        await db.command({ping: 1});
        console.log(`Connected to MongoDB at ${config.hostname}`);
    } catch (ex) {
        console.log(`Unable to connect to database with ${url} because ${ex.message}`);
        process.exit(1);
    }
})();

// --- Users ---
function getUserByUsername(username) {
  return userCollection.findOne({ usernameLower: username.trim().toLowerCase() });
}

function getUserByEmail(email) {
  return userCollection.findOne({ email: email.trim().toLowerCase() });
}

function getUserByToken(token) {
  if (!token) return null;
  return userCollection.findOne({ token });
}

async function addUser(user) {
  await userCollection.insertOne(user);
}

async function updateUserToken(username, token) {
  await userCollection.updateOne(
    { usernameLower: username.trim().toLowerCase() },
    token ? { $set: { token } } : { $unset: { token: '' } }
  );
}

// --- Saved Ideas ---
function getIdeasByOwner(owner) {
  return ideaCollection.find({ owner }).sort({ _id: -1 }).toArray();
}

async function findUserIdeaByTitle(owner, title) {
  const normalized = title.trim().toLowerCase();
  const ideas = await ideaCollection.find({ owner }).toArray();
  return ideas.find((i) => i.title.trim().toLowerCase() === normalized) || null;
}

async function addIdea(idea) {
  await ideaCollection.insertOne(idea);
  return idea;
}

async function deleteIdea(id, owner) {
  await ideaCollection.deleteOne({ id, owner });
}

// --- Reviews ---
function getAllReviews() {
  return reviewCollection.find({}).sort({ _id: -1 }).toArray();
}

function getReviewById(id) {
  return reviewCollection.findOne({ id });
}

async function addReview(review) {
  await reviewCollection.insertOne(review);
}

async function updateReviewVotes(id, likes, dislikes) {
  await reviewCollection.updateOne({ id }, { $set: { likes, dislikes } });
}

module.exports = {
    getUserByUsername,
    getUserByEmail,
    getUserByToken,
    addUser,
    updateUserToken,
    getIdeasByOwner,
    findUserIdeaByTitle,
    addIdea,
    deleteIdea,
    getAllReviews,
    getReviewById,
    addReview,
    updateReviewVotes,
}