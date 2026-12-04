import { getCollection, newDocument } from "../libs/db.js";
import {
  getLanguageName,
  pollBatchResults,
  submitBatch,
  getJudge0LanguageId,
} from "../libs/judge0.lib.js";

async function evaluate(sourceCode, languageId, testCases) {
  const submissions = testCases.map((testCase) => ({
    source_code: sourceCode,
    language_id: languageId,
    stdin: testCase.input,
  }));
  const results = await pollBatchResults(
    (await submitBatch(submissions)).map((submission) => submission.token)
  );
  let allPassed = true;
  const detailedResults = results.map((result, index) => {
    const stdout = result.stdout?.trim();
    const expected = testCases[index].output?.trim();
    const passed = stdout === expected;
    if (!passed) allPassed = false;

    return {
      testCase: index + 1,
      passed,
      input: testCases[index].input,
      stdout,
      expected,
      stderr: result.stderr || null,
      compile_output: result.compile_output || null,
      status: result.status.description,
      memory: result.memory ? `${result.memory} KB` : undefined,
      time: result.time ? `${result.time} s` : undefined,
    };
  });

  return { allPassed, detailedResults };
}

async function saveSubmission({
  userId,
  problemId,
  sourceCode,
  languageId,
  stdin,
  allPassed,
  detailedResults,
}) {
  const submission = newDocument({
    userId,
    problemId,
    sourceCode,
    language: getLanguageName(languageId),
    stdin,
    stdout: JSON.stringify(detailedResults.map((result) => result.stdout)),
    stderr: detailedResults.some((result) => result.stderr)
      ? JSON.stringify(detailedResults.map((result) => result.stderr))
      : null,
    compileOutput: detailedResults.some((result) => result.compile_output)
      ? JSON.stringify(detailedResults.map((result) => result.compile_output))
      : null,
    status: allPassed ? "Accepted" : "Wrong Answer",
    memory: detailedResults.some((result) => result.memory)
      ? JSON.stringify(detailedResults.map((result) => result.memory))
      : null,
    time: detailedResults.some((result) => result.time)
      ? JSON.stringify(detailedResults.map((result) => result.time))
      : null,
  });
  await getCollection("submissions").insertOne(submission);

  if (detailedResults.length) {
    await getCollection("testCaseResults").insertMany(
      detailedResults.map((result) =>
        newDocument({
          submissionId: submission.id,
          testCase: result.testCase,
          passed: result.passed,
          stdout: result.stdout,
          expected: result.expected,
          stderr: result.stderr,
          compileOutput: result.compile_output,
          status: result.status,
          memory: result.memory,
          time: result.time,
        })
      )
    );
  }

  if (allPassed) {
    await getCollection("problemSolved").updateOne(
      { userId, problemId },
      {
        $setOnInsert: newDocument({ userId, problemId }),
      },
      { upsert: true }
    );
  }

  const testCases = await getCollection("testCaseResults")
    .find({ submissionId: submission.id })
    .sort({ testCase: 1 })
    .toArray();

  return { ...submission, testCases };
}

export const executeCode = async (req, res) => {
  try {
    const { source_code, language_id, stdin, expected_outputs, problemId } =
      req.body;

    if (
      !Array.isArray(stdin) ||
      stdin.length === 0 ||
      !Array.isArray(expected_outputs) ||
      expected_outputs.length !== stdin.length
    ) {
      return res.status(400).json({ error: "Invalid or Missing test cases" });
    }

    const { allPassed, detailedResults } = await evaluate(
      source_code,
      language_id,
      stdin.map((input, index) => ({
        input,
        output: expected_outputs[index],
      }))
    );
    const submission = await saveSubmission({
      userId: req.user.id,
      problemId,
      sourceCode: source_code,
      languageId: language_id,
      stdin: stdin.join("\n"),
      allPassed,
      detailedResults,
    });

    return res.status(200).json({
      success: true,
      message: "Code Executed! Successfully!",
      submission,
    });
  } catch (error) {
    console.error("Error executing code:", error);
    return res.status(500).json({ error: "Failed to execute code" });
  }
};

export const runCode = async (req, res) => {
  try {
    const { source_code, language_id, language, problemId } = req.body;
    const languageId = language_id || getJudge0LanguageId(language);

    if (!languageId) {
      return res.status(400).json({ error: "Invalid or missing language" });
    }

    const testCases = await getCollection("testCases")
      .find({ problemId, isHidden: false })
      .sort({ createdAt: 1 })
      .toArray();

    if (!testCases.length) {
      return res
        .status(404)
        .json({ error: "No public test cases found for this problem" });
    }

    const { allPassed, detailedResults } = await evaluate(
      source_code,
      languageId,
      testCases
    );

    return res.status(200).json({
      success: true,
      message: "Code run completed",
      allPassed,
      results: detailedResults,
    });
  } catch (error) {
    console.error("Error running code:", error);
    return res.status(500).json({ error: "Failed to run code" });
  }
};

export const submitCode = async (req, res) => {
  try {
    const { source_code, language_id, language, problemId } = req.body;
    const languageId = language_id || getJudge0LanguageId(language);

    if (!languageId) {
      return res.status(400).json({ error: "Invalid or missing language" });
    }

    const testCases = await getCollection("testCases")
      .find({ problemId })
      .sort({ createdAt: 1 })
      .toArray();

    if (!testCases.length) {
      return res.status(404).json({ error: "No test cases found for this problem" });
    }

    const { allPassed, detailedResults } = await evaluate(
      source_code,
      languageId,
      testCases
    );
    const submission = await saveSubmission({
      userId: req.user.id,
      problemId,
      sourceCode: source_code,
      languageId,
      stdin: testCases.map((testCase) => testCase.input).join("\n"),
      allPassed,
      detailedResults,
    });

    return res.status(200).json({
      success: true,
      message: allPassed
        ? "All test cases passed!"
        : "Some test cases failed.",
      submission,
    });
  } catch (error) {
    console.error("Error submitting code:", error);
    return res.status(500).json({ error: "Failed to submit code" });
  }
};
