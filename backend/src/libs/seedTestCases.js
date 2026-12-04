import "dotenv/config";
import {
  connectDb,
  disconnectDb,
  getCollection,
  newDocument,
} from "./db.js";

async function seedTestCases() {
  console.log("Starting testcase migration to TestCase collection...");
  try {
    await connectDb();
    const problems = await getCollection("problems").find({}).toArray();
    const testCases = getCollection("testCases");
    console.log(`Found ${problems.length} problems to process.`);

    for (const problem of problems) {
      const existingCount = await testCases.countDocuments({
        problemId: problem.id,
      });

      if (existingCount > 0) {
        console.log(
          `Problem "${problem.title}" already has ${existingCount} test cases seeded. Skipping.`
        );
        continue;
      }

      if (!Array.isArray(problem.testcases)) {
        console.log(
          `Problem "${problem.title}" has no valid testcase array. Skipping.`
        );
        continue;
      }

      const documents = problem.testcases.map((testCase, index) =>
        newDocument({
          problemId: problem.id,
          input:
            testCase.input !== undefined ? String(testCase.input) : "",
          output:
            testCase.output !== undefined ? String(testCase.output) : "",
          isHidden: index >= 2,
        })
      );

      if (documents.length) {
        await testCases.insertMany(documents);
      }
      console.log(
        `Seeded ${documents.length} test cases for "${problem.title}".`
      );
    }

    console.log("Testcase seeding completed successfully!");
  } catch (error) {
    console.error("Testcase seeding failed:", error);
    process.exitCode = 1;
  } finally {
    await disconnectDb();
  }
}

seedTestCases();
