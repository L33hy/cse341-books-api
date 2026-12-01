
const express = require("express");
const router = express.Router();

const { getDatabase } = require("../config/database");

/**
 * @swagger
 * components:
 *   schemas:
 *     Author:
 *       type: object
 *       properties:
 *         id:
 *           type: string
 *           example: a1
 *         name:
 *           type: string
 *           example: Chinua Achebe
 *         birthYear:
 *           type: integer
 *           example: 1930
 */

/**
 * @swagger
 * /authors:
 *   get:
 *     summary: Retrieve all authors
 *     description: Returns a list of all authors in the database.
 *     tags: [Authors]
 *     responses:
 *       200:
 *         description: Successfully retrieved all authors.
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 $ref: '#/components/schemas/Author'
 *       500:
 *         description: Internal server error.
 */
router.get("/", async (req, res) => {
  try {
    const db = getDatabase();

    const authors = await db.collection("authors")
      .find({})
      .project({
        _id: 0,
        id: 1,
        name: 1,
        birthYear: 1
      })
      .toArray();

    res.status(200).json(authors);

  } catch (error) {
    console.error("Error retrieving authors:", error);

    res.status(500).json({
      message: "Internal server error"
    });
  }
});

/**
 * @swagger
 * /authors/{id}:
 *   get:
 *     summary: Retrieve an author by ID
 *     tags: [Authors]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The author's ID.
 *     responses:
 *       200:
 *         description: Author successfully retrieved.
 *         content:
 *           application/json:
 *             schema:
 *               $ref: '#/components/schemas/Author'
 *       404:
 *         description: Author not found.
 *       500:
 *         description: Internal server error.
 */
router.get("/:id", async (req, res) => {
  try {
    const db = getDatabase();

    const author = await db.collection("authors").findOne(
      { id: req.params.id },
      {
        projection: {
          _id: 0,
          id: 1,
          name: 1,
          birthYear: 1
        }
      }
    );

    if (!author) {
      return res.status(404).json({
        message: "Author not found"
      });
    }

    res.status(200).json(author);

  } catch (error) {
    console.error("Error retrieving author:", error);

    res.status(500).json({
      message: "Internal server error"
    });
  }
});

/**
 * @swagger
 * /authors:
 *   post:
 *     summary: Create a new author
 *     tags: [Authors]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             $ref: '#/components/schemas/Author'
 *     responses:
 *       201:
 *         description: Author successfully created.
 *       400:
 *         description: Invalid fields or author ID already exists.
 *       500:
 *         description: Internal server error.
 */
router.post("/", async (req, res) => {
  try {
    const db = getDatabase();

    const { id, name, birthYear } = req.body;

    if (
      typeof id !== "string" || !id.trim() ||
      typeof name !== "string" || !name.trim() ||
      !Number.isInteger(birthYear) ||
      birthYear > new Date().getFullYear()
    ) {
      return res.status(400).json({
        message: "Invalid or missing author fields"
      });
    }

    const authorId = id.trim();

    const existingAuthor = await db.collection("authors")
      .findOne({ id: authorId });

    if (existingAuthor) {
      return res.status(400).json({
        message: "Author ID already exists"
      });
    }

    const newAuthor = {
      id: authorId,
      name: name.trim(),
      birthYear
    };

    await db.collection("authors").insertOne(newAuthor);

    res.status(201).json(newAuthor);

  } catch (error) {
    console.error("Error creating author:", error);

    res.status(500).json({
      message: "Internal server error"
    });
  }
});

/**
 * @swagger
 * /authors/{id}:
 *   put:
 *     summary: Update an existing author
 *     tags: [Authors]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The author's ID.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - name
 *               - birthYear
 *             properties:
 *               name:
 *                 type: string
 *                 example: Chinua Achebe
 *               birthYear:
 *                 type: integer
 *                 example: 1930
 *     responses:
 *       200:
 *         description: Author successfully updated.
 *       400:
 *         description: Invalid or missing author fields.
 *       404:
 *         description: Author not found.
 *       500:
 *         description: Internal server error.
 */
router.put("/:id", async (req, res) => {
  try {
    const db = getDatabase();

    const { name, birthYear } = req.body;
    const authorId = req.params.id;

    if (
      typeof name !== "string" || !name.trim() ||
      !Number.isInteger(birthYear) ||
      birthYear > new Date().getFullYear()
    ) {
      return res.status(400).json({
        message: "Invalid or missing author fields"
      });
    }

    const result = await db.collection("authors").updateOne(
      { id: authorId },
      {
        $set: {
          name: name.trim(),
          birthYear
        }
      }
    );

    if (result.matchedCount === 0) {
      return res.status(404).json({
        message: "Author not found"
      });
    }

    const updatedAuthor = await db.collection("authors").findOne(
      { id: authorId },
      {
        projection: {
          _id: 0,
          id: 1,
          name: 1,
          birthYear: 1
        }
      }
    );

    res.status(200).json(updatedAuthor);

  } catch (error) {
    console.error("Error updating author:", error);

    res.status(500).json({
      message: "Internal server error"
    });
  }
});

/**
 * @swagger
 * /authors/{id}:
 *   delete:
 *     summary: Delete an author
 *     description: Deletes an author if no books reference that author.
 *     tags: [Authors]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The author's ID.
 *     responses:
 *       204:
 *         description: Author successfully deleted.
 *       404:
 *         description: Author not found.
 *       409:
 *         description: Cannot delete author because books still reference this author.
 *       500:
 *         description: Internal server error.
 */
router.delete("/:id", async (req, res) => {
  try {
    const db = getDatabase();
    const authorId = req.params.id;

    const author = await db.collection("authors").findOne({
      id: authorId
    });

    if (!author) {
      return res.status(404).json({
        message: "Author not found"
      });
    }

    const existingBook = await db.collection("books").findOne({
      authorId: authorId
    });

    if (existingBook) {
      return res.status(409).json({
        message: "Cannot delete author because books still reference this author"
      });
    }

    await db.collection("authors").deleteOne({
      id: authorId
    });

    res.status(204).send();

  } catch (error) {
    console.error("Error deleting author:", error);

    res.status(500).json({
      message: "Internal server error"
    });
  }
});

module.exports = router;
