import { getCollection, newDocument } from "../libs/db.js";
import {
  getJudge0LanguageId,
  pollBatchResults,
  submitBatch,
} from "../libs/judge0.lib.js";

async function verifyReferenceSolutions(referenceSolutions, testcases, res, isUpdate = false) {
  for (const [language, solutionCode] of Object.entries(referenceSolutions || {})) {
    const languageId = getJudge0LanguageId(language);

    if (!languageId) {
      res.status(400).json({ error: `Language ${language} is not supported` });
      return false;
    }

    const submissions = testcases.map(({ input, output }) => ({
      source_code: solutionCode,
      language_id: languageId,
      stdin: input,
      expected_output: output.trim(),
    }));
    const results = await pollBatchResults(
      (await submitBatch(submissions)).map((submission) => submission.token)
    );

    for (let index = 0; index < results.length; index += 1) {
      if (results[index].status.id !== 3) {
        const suffix = isUpdate ? " during update verification" : "";
        res.status(400).json({
          error: `Testcase ${index + 1} failed for language ${language}${suffix}.`,
        });
        return false;
      }
    }
  }

  return true;
}

export const createProblem = async (req, res) => {
  const {
    title,
    description,
    difficulty,
    tags,
    examples,
    constraints,
    testcases,
    codeSnippets,
    referenceSolutions,
  } = req.body;

  try {
    if (
      !(await verifyReferenceSolutions(
        referenceSolutions,
        testcases,
        res
      ))
    ) {
      return;
    }

    const problem = newDocument({
      title,
      description,
      difficulty,
      tags,
      examples,
      constraints,
      testcases,
      codeSnippets,
      referenceSolutions,
      userId: req.user.id,
      hints: req.body.hints || null,
      editorial: req.body.editorial || null,
    });
    await getCollection("problems").insertOne(problem);

    return res.status(201).json({
      success: true,
      message: "Problem Created Successfully",
      problem,
    });
  } catch (error) {
    console.error("Error creating problem:", error);
    return res.status(500).json({ error: "Error While Creating Problem" });
  }
};

export const getAllProblems = async (req, res) => {
  try {
    const [problems, solvedRecords] = await Promise.all([
      getCollection("problems").find({}).toArray(),
      getCollection("problemSolved").find({ userId: req.user.id }).toArray(),
    ]);
    const solvedByProblemId = new Map(
      solvedRecords.map((record) => [record.problemId, record])
    );

    return res.status(200).json({
      success: true,
      message: "Problems fetched successfully",
      problems: problems.map((problem) => ({
        ...problem,
        solvedBy: solvedByProblemId.has(problem.id)
          ? [solvedByProblemId.get(problem.id)]
          : [],
      })),
    });
  } catch (error) {
    console.error("Error fetching problems:", error);
    return res.status(500).json({ error: "Error While Fetching Problems" });
  }
};

export const getProblemById = async (req, res) => {
  try {
    const problem = await getCollection("problems").findOne({
      id: req.params.id,
    });

    if (!problem) {
      return res.status(404).json({ error: "Problem not found." });
    }

    return res.status(200).json({
      success: true,
      message: "Problem fetched successfully",
      problem,
    });
  } catch (error) {
    console.error("Error fetching problem:", error);
    return res.status(500).json({ error: "Error While Fetching Problem by id" });
  }
};

export const updateProblem = async (req, res) => {
  const {
    title,
    description,
    difficulty,
    tags,
    examples,
    constraints,
    hints,
    editorial,
    testcases,
    codeSnippets,
    referenceSolutions,
  } = req.body;

  try {
    const problems = getCollection("problems");
    const existing = await problems.findOne({ id: req.params.id });
    if (!existing) {
      return res.status(404).json({ error: "Problem not found" });
    }

    if (
      !(await verifyReferenceSolutions(
        referenceSolutions,
        testcases,
        res,
        true
      ))
    ) {
      return;
    }

    await problems.updateOne(
      { id: req.params.id },
      {
        $set: {
          title,
          description,
          difficulty,
          tags,
          examples,
          constraints,
          hints,
          editorial,
          testcases,
          codeSnippets,
          referenceSolutions,
          updatedAt: new Date(),
        },
      }
    );
    const problem = await problems.findOne({ id: req.params.id });

    return res.status(200).json({
      success: true,
      message: "Problem Updated Successfully",
      problem,
    });
  } catch (error) {
    console.error("Error updating problem:", error);
    return res.status(500).json({ error: "Error While Updating Problem" });
  }
};

export const deleteProblem = async (req, res) => {
  const { id } = req.params;

  try {
    const result = await getCollection("problems").deleteOne({ id });
    if (!result.deletedCount) {
      return res.status(404).json({ error: "Problem Not found" });
    }

    const submissionIds = await getCollection("submissions")
      .find({ problemId: id }, { projection: { id: 1 } })
      .toArray();
    const relatedSubmissionIds = submissionIds.map(
      (submission) => submission.id
    );

    await Promise.all([
      getCollection("submissions").deleteMany({ problemId: id }),
      getCollection("testCaseResults").deleteMany({
        submissionId: { $in: relatedSubmissionIds },
      }),
      getCollection("problemSolved").deleteMany({ problemId: id }),
      getCollection("problemInPlaylist").deleteMany({ problemId: id }),
      getCollection("testCases").deleteMany({ problemId: id }),
    ]);

    return res.status(200).json({
      success: true,
      message: "Problem deleted Successfully",
    });
  } catch (error) {
    console.error("Error deleting problem:", error);
    return res.status(500).json({ error: "Error While deleting the problem" });
  }
};

export const getAllProblemsSolvedByUser = async (req, res) => {
  try {
    const solvedRecords = await getCollection("problemSolved")
      .find({ userId: req.user.id })
      .toArray();
    const problemIds = solvedRecords.map((record) => record.problemId);
    const problems = problemIds.length
      ? await getCollection("problems")
          .find({ id: { $in: problemIds } })
          .toArray()
      : [];
    const solvedByProblemId = new Map(
      solvedRecords.map((record) => [record.problemId, record])
    );

    return res.status(200).json({
      success: true,
      message: "Problems fetched successfully",
      problems: problems.map((problem) => ({
        ...problem,
        solvedBy: [solvedByProblemId.get(problem.id)],
      })),
    });
  } catch (error) {
    console.error("Error fetching solved problems:", error);
    return res.status(500).json({ error: "Failed to fetch problems" });
  }
};
