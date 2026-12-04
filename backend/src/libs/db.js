import { randomUUID } from "node:crypto";
import { MongoClient } from "mongodb";

let client;
let database;

const indexes = {
  users: [[{ email: 1 }, { unique: true }]],
  submissions: [[{ userId: 1, createdAt: -1 }, {}], [{ problemId: 1 }, {}]],
  problemSolved: [[{ userId: 1, problemId: 1 }, { unique: true }]],
  playlists: [[{ userId: 1, name: 1 }, { unique: true }]],
  problemInPlaylist: [[{ playListId: 1, problemId: 1 }, { unique: true }]],
  testCases: [[{ problemId: 1, isHidden: 1, createdAt: 1 }, {}]],
  testCaseResults: [[{ submissionId: 1, testCase: 1 }, {}]],
};

export async function connectDb() {
  if (database) {
    return database;
  }

  const uri =
    process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/leetlab";
  const nextClient = new MongoClient(uri);

  try {
    await nextClient.connect();
    const nextDatabase = nextClient.db();
    await Promise.all(
      Object.entries(indexes).map(([collectionName, collectionIndexes]) =>
        Promise.all(
          collectionIndexes.map(([keys, options]) =>
            nextDatabase.collection(collectionName).createIndex(keys, options)
          )
        )
      )
    );

    client = nextClient;
    database = nextDatabase;
    return database;
  } catch (error) {
    await nextClient.close();
    throw error;
  }
}

export async function disconnectDb() {
  const connectedClient = client;
  client = undefined;
  database = undefined;
  await connectedClient?.close();
}

export function getCollection(name) {
  if (!database) {
    throw new Error("MongoDB is not connected");
  }

  return database.collection(name);
}

export function newDocument(fields) {
  const now = new Date();
  const id = randomUUID();

  return {
    ...fields,
    _id: id,
    id,
    createdAt: fields.createdAt || now,
    updatedAt: fields.updatedAt || now,
  };
}
