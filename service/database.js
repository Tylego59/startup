const { MongoClient } = require('mongodb');
const config = require('./dbConfig.json');

const url = `mongodb+srv://${config.userName}:${config.password}@${config.hostname}`;
const client = new MongoClient(url);
const db = client.db('startup');

const userCollection = db.collection('user');
const ideaCollection = db.collection('idea');
const reviewCollection = db.collection('review');

let dbReady = false;

function isDbConnected() {
  return dbReady;
}

// Connect with retry resilience and ensure unique indexes
(async function initDatabase() {
  while (!dbReady) {
    try {
      await client.connect();
      await db.command({ ping: 1 });
      await userCollection.createIndex({ usernameLower: 1 }, { unique: true });
      await userCollection.createIndex({ email: 1 }, { unique: true });
      await ideaCollection.createIndex({ owner: 1, title: 1 }, { unique: true });
      dbReady = true;
      console.log(`Connected to MongoDB at ${config.hostname}`);
    } catch (ex) {
      dbReady = false;
      console.error(`Unable to connect to database with ${url} because ${ex.message}. Retrying in 5s...`);
      await new Promise((resolve) => setTimeout(resolve, 5000));
    }
  }
})();

// --- Users ---
function getUserByUsername(username) {
  if (!username) return null;
  return userCollection.findOne({ usernameLower: username.trim().toLowerCase() });
}

function getUserByEmail(email) {
  if (!email) return null;
  return userCollection.findOne({ email: email.trim().toLowerCase() });
}

function getUserByToken(token) {
  if (!token || typeof token !== 'string' || !token.trim()) return null;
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
  if (!id) return null;
  return reviewCollection.findOne({ id });
}

async function addReview(review) {
  await reviewCollection.insertOne(review);
}

async function updateReviewVotes(id, likes, dislikes) {
  await reviewCollection.updateOne({ id }, { $set: { likes, dislikes } });
}

// --- Friends & Requests ---
async function sendFriendRequest(fromUsername, toUsername) {
  const sender = await getUserByUsername(fromUsername);
  const target = await getUserByUsername(toUsername);
  if (!sender || !target) return { error: 'User not found' };
  if (sender.usernameLower === target.usernameLower) {
    return { error: 'You cannot add yourself as a friend' };
  }

  const targetFriends = target.friends || [];
  if (targetFriends.includes(sender.username)) {
    return { error: `You are already friends with ${target.username}` };
  }

  // If the target already sent a request to the sender, auto-accept both sides
  const senderRequests = sender.friendRequests || [];
  if (senderRequests.includes(target.username)) {
    await acceptFriendRequest(sender.username, target.username);
    return { autoAccepted: true, targetUsername: target.username };
  }

  const targetRequests = target.friendRequests || [];
  if (targetRequests.includes(sender.username)) {
    return { error: `Friend request already sent to ${target.username}` };
  }

  await userCollection.updateOne(
    { usernameLower: target.usernameLower },
    { $addToSet: { friendRequests: sender.username } }
  );
  return { sent: true, targetUsername: target.username };
}

async function acceptFriendRequest(currentUsername, requesterUsername) {
  const current = await getUserByUsername(currentUsername);
  const requester = await getUserByUsername(requesterUsername);
  if (!current || !requester) return false;

  await userCollection.updateOne(
    { usernameLower: current.usernameLower },
    {
      $pull: { friendRequests: requester.username },
      $addToSet: { friends: requester.username },
    }
  );
  await userCollection.updateOne(
    { usernameLower: requester.usernameLower },
    {
      $pull: { friendRequests: current.username },
      $addToSet: { friends: current.username },
    }
  );
  return true;
}

async function declineFriendRequest(currentUsername, requesterUsername) {
  await userCollection.updateOne(
    { usernameLower: currentUsername.trim().toLowerCase() },
    { $pull: { friendRequests: requesterUsername } }
  );
}

async function removeFriend(currentUsername, friendUsername) {
  const current = await getUserByUsername(currentUsername);
  const friend = await getUserByUsername(friendUsername);
  if (!current || !friend) return;

  await userCollection.updateOne(
    { usernameLower: current.usernameLower },
    { $pull: { friends: friend.username } }
  );
  await userCollection.updateOne(
    { usernameLower: friend.usernameLower },
    { $pull: { friends: current.username } }
  );
}

module.exports = {
  isDbConnected,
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
  sendFriendRequest,
  acceptFriendRequest,
  declineFriendRequest,
  removeFriend,
};