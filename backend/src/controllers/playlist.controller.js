import { getCollection, newDocument } from "../libs/db.js";

async function attachProblems(playlists) {
  const playlistIds = playlists.map((playlist) => playlist.id);
  const memberships = playlistIds.length
    ? await getCollection("problemInPlaylist")
        .find({ playListId: { $in: playlistIds } })
        .toArray()
    : [];
  const problemIds = [...new Set(memberships.map(({ problemId }) => problemId))];
  const problems = problemIds.length
    ? await getCollection("problems")
        .find({ id: { $in: problemIds } })
        .toArray()
    : [];
  const problemsById = new Map(problems.map((problem) => [problem.id, problem]));
  const membershipsByPlaylist = new Map();

  for (const membership of memberships) {
    const list = membershipsByPlaylist.get(membership.playListId) || [];
    list.push({ ...membership, problem: problemsById.get(membership.problemId) });
    membershipsByPlaylist.set(membership.playListId, list);
  }

  return playlists.map((playlist) => ({
    ...playlist,
    problems: membershipsByPlaylist.get(playlist.id) || [],
  }));
}

export const createPlayList = async (req, res) => {
  try {
    const playlist = newDocument({
      name: req.body.name,
      description: req.body.description || null,
      userId: req.user.id,
    });
    await getCollection("playlists").insertOne(playlist);

    return res.status(200).json({
      success: true,
      message: "Playlist created successfully",
      playList: playlist,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ error: "Playlist name already exists" });
    }

    console.error("Error creating playlist:", error);
    return res.status(500).json({ error: "Failed to create playlist" });
  }
};

export const getPlayAllListDetails = async (req, res) => {
  try {
    const playlists = await getCollection("playlists")
      .find({ userId: req.user.id })
      .toArray();

    return res.status(200).json({
      success: true,
      message: "Playlist fetched successfully",
      playLists: await attachProblems(playlists),
    });
  } catch (error) {
    console.error("Error fetching playlists:", error);
    return res.status(500).json({ error: "Failed to fetch playlist" });
  }
};

export const getPlayListDetails = async (req, res) => {
  try {
    const playlist = await getCollection("playlists").findOne({
      id: req.params.playlistId,
      userId: req.user.id,
    });

    if (!playlist) {
      return res.status(404).json({ error: "Playlist not found" });
    }

    const [playlistWithProblems] = await attachProblems([playlist]);
    return res.status(200).json({
      success: true,
      message: "Playlist fetched successfully",
      playList: playlistWithProblems,
    });
  } catch (error) {
    console.error("Error fetching playlist details:", error);
    return res.status(500).json({ error: "Failed to fetch playlist" });
  }
};

export const addProblemToPlaylist = async (req, res) => {
  const { playlistId } = req.params;
  const { problemIds } = req.body;

  try {
    if (!Array.isArray(problemIds) || problemIds.length === 0) {
      return res.status(400).json({ error: "Invalid or missing problemIds" });
    }

    const playlist = await getCollection("playlists").findOne({
      id: playlistId,
      userId: req.user.id,
    });
    if (!playlist) {
      return res.status(404).json({ error: "Playlist not found" });
    }

    const documents = problemIds.map((problemId) =>
      newDocument({ playListId: playlistId, problemId })
    );
    const result = await getCollection("problemInPlaylist").insertMany(
      documents,
      { ordered: true }
    );

    return res.status(201).json({
      success: true,
      message: "Problems added to playlist successfully",
      problemsInPlaylist: { count: result.insertedCount },
    });
  } catch (error) {
    console.error("Error adding problems to playlist:", error);
    return res.status(500).json({ error: "Failed to add problems to playlist" });
  }
};

export const deletePlayList = async (req, res) => {
  const { playlistId } = req.params;

  try {
    const result = await getCollection("playlists").deleteOne({
      id: playlistId,
      userId: req.user.id,
    });

    if (!result.deletedCount) {
      return res.status(404).json({ error: "Playlist not found" });
    }

    await getCollection("problemInPlaylist").deleteMany({
      playListId: playlistId,
    });

    return res.status(200).json({
      success: true,
      message: "Playlist deleted successfully",
    });
  } catch (error) {
    console.error("Error deleting playlist:", error);
    return res.status(500).json({ error: "Failed to delete playlist" });
  }
};

export const removeProblemFromPlaylist = async (req, res) => {
  const { playlistId } = req.params;
  const { problemIds } = req.body;

  try {
    if (!Array.isArray(problemIds) || problemIds.length === 0) {
      return res.status(400).json({ error: "Invalid or missing problemIds" });
    }

    const playlist = await getCollection("playlists").findOne({
      id: playlistId,
      userId: req.user.id,
    });
    if (!playlist) {
      return res.status(404).json({ error: "Playlist not found" });
    }

    const result = await getCollection("problemInPlaylist").deleteMany({
      playListId: playlistId,
      problemId: { $in: problemIds },
    });

    return res.status(200).json({
      success: true,
      message: "Problem removed from playlist successfully",
      deletedProblem: { count: result.deletedCount },
    });
  } catch (error) {
    console.error("Error removing problem from playlist:", error);
    return res.status(500).json({ error: "Failed to remove problem from playlist" });
  }
};
