import { getCollection } from "../libs/db.js";

export const getAllSubmission = async (req, res) => {
  try {
    const submissions = await getCollection("submissions")
      .find({ userId: req.user.id })
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      message: "Submissions fetched successfully",
      submissions,
    });
  } catch (error) {
    console.error("Fetch submissions error:", error);
    return res.status(500).json({ error: "Failed to fetch submissions" });
  }
};

export const getSubmissionsForProblem = async (req, res) => {
  try {
    const submissions = await getCollection("submissions")
      .find({
        userId: req.user.id,
        problemId: req.params.problemId,
      })
      .sort({ createdAt: -1 })
      .toArray();

    return res.status(200).json({
      success: true,
      message: "Submission fetched successfully",
      submissions,
    });
  } catch (error) {
    console.error("Fetch submissions error:", error);
    return res.status(500).json({ error: "Failed to fetch submissions" });
  }
};

export const getAllTheSubmissionsForProblem = async (req, res) => {
  try {
    const filter = { problemId: req.params.problemId };
    const [totalSubmissions, acceptedSubmissions] = await Promise.all([
      getCollection("submissions").countDocuments(filter),
      getCollection("submissions").countDocuments({
        ...filter,
        status: "Accepted",
      }),
    ]);
    const successRate =
      totalSubmissions > 0
        ? Math.round((acceptedSubmissions / totalSubmissions) * 100)
        : 0;

    return res.status(200).json({
      success: true,
      message: "Submissions Fetched successfully",
      count: totalSubmissions,
      successRate,
    });
  } catch (error) {
    console.error("Fetch submission counts error:", error);
    return res.status(500).json({ error: "Failed to fetch submissions" });
  }
};
