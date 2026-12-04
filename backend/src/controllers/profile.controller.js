import { getCollection } from "../libs/db.js";

export const getUserProfileData = async (req, res) => {
  try {
    const [solvedRecords, allProblems, recentSubmissions, userPlaylists] =
      await Promise.all([
        getCollection("problemSolved")
          .find({ userId: req.user.id })
          .toArray(),
        getCollection("problems")
          .find({}, { projection: { id: 1, difficulty: 1 } })
          .toArray(),
        getCollection("submissions")
          .find({ userId: req.user.id })
          .sort({ createdAt: -1 })
          .limit(20)
          .toArray(),
        getCollection("playlists")
          .find({ userId: req.user.id })
          .toArray(),
      ]);

    const solvedProblemIds = new Set(
      solvedRecords.map((record) => record.problemId)
    );
    const solvedCounts = { EASY: 0, MEDIUM: 0, HARD: 0 };
    const totalCounts = { EASY: 0, MEDIUM: 0, HARD: 0 };

    for (const problem of allProblems) {
      if (totalCounts[problem.difficulty] !== undefined) {
        totalCounts[problem.difficulty] += 1;
      }
      if (
        solvedProblemIds.has(problem.id) &&
        solvedCounts[problem.difficulty] !== undefined
      ) {
        solvedCounts[problem.difficulty] += 1;
      }
    }

    const [problemTitles, playlistCounts] = await Promise.all([
      getCollection("problems")
        .find(
          { id: { $in: recentSubmissions.map(({ problemId }) => problemId) } },
          { projection: { id: 1, title: 1 } }
        )
        .toArray(),
      Promise.all(
        userPlaylists.map((playlist) =>
          getCollection("problemInPlaylist").countDocuments({
            playListId: playlist.id,
          })
        )
      ),
    ]);
    const titlesById = new Map(
      problemTitles.map((problem) => [problem.id, problem.title])
    );

    const totalSolved = solvedRecords.length;
    const totalSystem = Object.values(totalCounts).reduce(
      (total, count) => total + count,
      0
    );

    return res.status(200).json({
      success: true,
      profile: {
        user: {
          id: req.user.id,
          name: req.user.name,
          email: req.user.email,
          image: req.user.image,
          role: req.user.role,
        },
        stats: {
          solved: { total: totalSolved, ...solvedCounts },
          total: { total: totalSystem, ...totalCounts },
        },
        submissions: recentSubmissions.map((submission) => ({
          ...submission,
          problem: { title: titlesById.get(submission.problemId) || "" },
        })),
        playlists: userPlaylists.map((playlist, index) => ({
          ...playlist,
          _count: { problems: playlistCounts[index] },
        })),
      },
    });
  } catch (error) {
    console.error("Error fetching user profile data:", error);
    return res.status(500).json({
      error: "Error while fetching user profile data",
    });
  }
};
