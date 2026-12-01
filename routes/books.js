
const express = require("express");
const router = express.Router();

const { getDatabase } = require("../config/database");

// Validate publication date format (YYYY-MM-DD)
const isValidPublicationDate = (date) => {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return false;
  }

  const parsedDate = new Date(`${date}T00:00:00Z`);

  return !Number.isNaN(parsedDate.getTime()) &&
    parsedDate.toISOString().slice(0, 10) === date;
};

/**
 * @swagger
 * /books:
 *   get:
 *     summary: Retrieve all books
 *     description: Returns a list of all books in the database.
 *     tags: [Books]
 *     responses:
 *       200:
 *         description: Successfully retrieved all books.
 *         content:
 *           application/json:
 *             schema:
 *               type: array
 *               items:
 *                 type: object
 *                 properties:
 *                   id:
 *                     type: string
 *                   authorId:
 *                     type: string
 *                   title:
 *                     type: string
 *                   publicationDate:
 *                     type: string
 *                     example: "1958-06-17"
 *       500:
 *         description: Internal server error.
 */

router.get("/", async (req, res) => {
  try {
    const db = getDatabase();

    const books = await db.collection("books")
      .find({})
      .project({
        _id: 0,
        id: 1,
        authorId: 1,
        title: 1,
        publicationDate: 1
      })
      .toArray();

    res.status(200).json(books);
  } catch (error) {
    console.error("Error retrieving books:", error);

    res.status(500).json({
      message: "Internal server error"
    });
  }
});

/**
 * @swagger
 * /books/{id}:
 *   get:
 *     summary: Retrieve a book by ID
 *     description: Returns a single book using its unique ID.
 *     tags: [Books]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The unique ID of the book.
 *     responses:
 *       200:
 *         description: Book retrieved successfully.
 *         content:
 *           application/json:
 *             schema:
 *               type: object
 *               properties:
 *                 id:
 *                   type: string
 *                 authorId:
 *                   type: string
 *                 title:
 *                   type: string
 *                 publicationDate:
 *                   type: string
 *       404:
 *         description: Book not found.
 *       500:
 *         description: Internal server error.
 */
router.get("/:id", async (req, res) => {
  try {
    const db = getDatabase();
    const book = await db.collection("books").findOne(
      { id: req.params.id },
      {
        projection: {
          _id: 0,
          id: 1,
          authorId: 1,
          title: 1,
          publicationDate: 1
        }
      }
    );

    if (!book) {
      return res.status(404).json({
        message: "Book not found"
      });
    }

    res.status(200).json(book);
  } catch (error) {
    console.error("Error retrieving book:", error);

    res.status(500).json({
      message: "Internal server error"
    });
  }
});


/**
 * @swagger
 * /books:
 *   post:
 *     summary: Create a new book
 *     description: Creates a new book and links it to an existing author.
 *     tags: [Books]
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - id
 *               - authorId
 *               - title
 *               - publicationDate
 *             properties:
 *               id:
 *                 type: string
 *                 example: b10
 *               authorId:
 *                 type: string
 *                 example: a1
 *               title:
 *                 type: string
 *                 example: Things Fall Apart
 *               publicationDate:
 *                 type: string
 *                 format: date
 *                 example: "1958-06-17"
 *     responses:
 *       201:
 *         description: Book created successfully.
 *       400:
 *         description: Invalid fields, duplicate book ID, or referenced author does not exist.
 *       500:
 *         description: Internal server error.
 */


// POST - Create a new book
router.post("/", async (req, res) => {
  try {
    const db = getDatabase();

    const { id, authorId, title, publicationDate } = req.body;

    if (
      typeof id !== "string" || !id.trim() ||
      typeof authorId !== "string" || !authorId.trim() ||
      typeof title !== "string" || !title.trim() ||
      typeof publicationDate !== "string" ||
      !isValidPublicationDate(publicationDate.trim())
    ) {
      return res.status(400).json({
        message: "Invalid or missing book fields. Publication date must use YYYY-MM-DD format."
      });
    }

    const bookId = id.trim();
    const bookTitle = title.trim();
    const bookAuthorId = authorId.trim();

    const existingBook = await db.collection("books")
      .findOne({ id: bookId });

    if (existingBook) {
      return res.status(400).json({
        message: "Book ID already exists"
      });
    }

    const author = await db.collection("authors")
      .findOne({ id: bookAuthorId });

    if (!author) {
      return res.status(400).json({
        message: "Referenced author does not exist"
      });
    }

    const newBook = {
      id: bookId,
      authorId: bookAuthorId,
      title: bookTitle,
      publicationDate: publicationDate.trim()
    };

    await db.collection("books").insertOne(newBook);

    res.status(201).json(newBook);

  } catch (error) {
    console.error("Error creating book:", error);

    res.status(500).json({
      message: "Internal server error"
    });
  }
});


/**
 * @swagger
 * /books/{id}:
 *   put:
 *     summary: Update an existing book
 *     description: Updates a book using its unique ID.
 *     tags: [Books]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The unique ID of the book.
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - authorId
 *               - title
 *               - publicationDate
 *             properties:
 *               authorId:
 *                 type: string
 *                 example: a1
 *               title:
 *                 type: string
 *                 example: Things Fall Apart - Updated
 *               publicationDate:
 *                 type: string
 *                 format: date
 *                 example: "1958-06-17"
 *     responses:
 *       200:
 *         description: Book updated successfully.
 *       400:
 *         description: Invalid fields or referenced author does not exist.
 *       404:
 *         description: Book not found.
 *       500:
 *         description: Internal server error.
 */


// PUT - Update an existing book
router.put("/:id", async (req, res) => {
  try {
    const db = getDatabase();

    const { authorId, title, publicationDate } = req.body;
    const bookId = req.params.id;

    if (
      typeof authorId !== "string" || !authorId.trim() ||
      typeof title !== "string" || !title.trim() ||
      typeof publicationDate !== "string" ||
      !isValidPublicationDate(publicationDate.trim())
    ) {
      return res.status(400).json({
        message: "Invalid or missing book fields. Publication date must use YYYY-MM-DD format."
      });
    }

    const bookAuthorId = authorId.trim();

    const existingBook = await db.collection("books")
      .findOne({ id: bookId });

    if (!existingBook) {
      return res.status(404).json({
        message: "Book not found"
      });
    }

    const author = await db.collection("authors")
      .findOne({ id: bookAuthorId });

    if (!author) {
      return res.status(400).json({
        message: "Referenced author does not exist"
      });
    }

    await db.collection("books").updateOne(
      { id: bookId },
      {
        $set: {
          authorId: bookAuthorId,
          title: title.trim(),
          publicationDate: publicationDate.trim()
        }
      }
    );

    const updatedBook = await db.collection("books").findOne(
      { id: bookId },
      {
        projection: {
          _id: 0,
          id: 1,
          authorId: 1,
          title: 1,
          publicationDate: 1
        }
      }
    );

    res.status(200).json(updatedBook);

  } catch (error) {
    console.error("Error updating book:", error);

    res.status(500).json({
      message: "Internal server error"
    });
  }
});


/**
 * @swagger
 * /books/{id}:
 *   delete:
 *     summary: Delete a book
 *     description: Deletes a book using its unique ID.
 *     tags: [Books]
 *     parameters:
 *       - in: path
 *         name: id
 *         required: true
 *         schema:
 *           type: string
 *         description: The unique ID of the book.
 *     responses:
 *       204:
 *         description: Book deleted successfully.
 *       404:
 *         description: Book not found.
 *       500:
 *         description: Internal server error.
 */


// DELETE - Remove a book
router.delete("/:id", async (req, res) => {
  try {
    const db = getDatabase();
    const bookId = req.params.id;

    const result = await db.collection("books").deleteOne({
      id: bookId
    });

    if (result.deletedCount === 0) {
      return res.status(404).json({
        message: "Book not found"
      });
    }

    res.status(204).send();

  } catch (error) {
    console.error("Error deleting book:", error);

    res.status(500).json({
      message: "Internal server error"
    });
  }
});

module.exports = router;
