const { v7: uuid } = require("uuid");
const { validationResult } = require("express-validator");

const getCoordsForAddress = require("../util/geocode");
const Journal = require("../models/journal");
const HttpError = require("../models/http-error");

// GET /api/journal/:pid
const getEntryById = async (req, res, next) => {
  const entryId = req.params.pid;
  console.log("=== GET ENTRY BY ID ===");
  console.log("Requested entryId:", entryId);

  let entry;
  try {
    entry = await Journal.findById(entryId);
    console.log("DB result for entryId:", entry);
  } catch (err) {
    console.error("Error while fetching entry by id:", err);
    const error = new HttpError(
      "Something went wrong, could not find an entry.",
      500
    );
    return next(error);
  }

  if (!entry) {
    console.log("No entry found for this id.");
    const error = new HttpError(
      "Could not find an entry for the provided id.",
      404
    );
    return next(error);
  }

  res.json({ entry: entry.toObject({ getters: true }) });
};

// GET /api/journal/user/:uid
const getEntriesByUserId = async (req, res, next) => {
  const userId = req.params.uid;
  console.log("=== GET ENTRIES BY USER (Backend) ===");
  console.log("Requested userId:", userId);

  let entries;
  try {
    entries = await Journal.find({ author: userId });
    console.log("Raw DB result:", entries);
    console.log("Number of entries found:", entries ? entries.length : 0);
  } catch (err) {
    console.error("Error while fetching entries for user:", userId, err);
    const error = new HttpError(
      "Fetching entries failed, please try again later",
      500
    );
    return next(error);
  }

  if (!entries || entries.length === 0) {
    console.log("No entries found for this user, returning empty array.");
    return res.json({ entries: [] });
  }

  console.log("Returning entries for user:", userId);
  res.json({
    entries: entries.map((entry) => entry.toObject({ getters: true })),
  });
};

// POST /api/journal
const createEntry = async (req, res, next) => {
  console.log("=== CREATE ENTRY ===");
  console.log("Request body:", req.body);

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log("Validation errors:", errors.array());
    return next(
      new HttpError("Invalid inputs passed, please check your data.", 422)
    );
  }

  const { headline, journalText, locationName, author } = req.body;

  let coordinates;
  try {
    console.log("Requesting coordinates for address:", locationName);
    coordinates = await getCoordsForAddress(locationName);
    console.log("Received coordinates:", coordinates);
  } catch (error) {
    console.error("Error while getting coordinates:", error);
    return next(error);
  }

  const createdEntry = new Journal({
    id: uuid(), // extra field, Mongo still uses _id internally
    headline,
    journalText,
    photo:
      "https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSpPkm3Hhfm2fa7zZFgK0HQrD8yvwSBmnm_Gw&s",
    locationName,
    coordinates: {
      latitude: coordinates.lat,
      longitude: coordinates.lng,
    },
    author,
  });

  console.log("Created entry object before save:", createdEntry);

  try {
    await createdEntry.save();
    console.log("✅ Entry saved to database, id:", createdEntry.id);
  } catch (err) {
    console.error("Error while saving new entry:", err);
    const error = new HttpError(
      "Creating entry failed, please try again",
      500
    );
    return next(error);
  }

  res.status(201).json({ entry: createdEntry.toObject({ getters: true }) });
};

// PATCH /api/journal/:pid
const updateEntry = async (req, res, next) => {
  console.log("=== UPDATE ENTRY ===");
  console.log("Request params:", req.params);
  console.log("Request body:", req.body);

  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log("Validation errors:", errors.array());
    return next(
      new HttpError("Invalid inputs passed, please check your data.", 422)
    );
  }

  const { headline, journalText } = req.body;
  const entryId = req.params.pid;

  let entry;
  try {
    console.log("Looking up entry with id:", entryId);
    entry = await Journal.findById(entryId);
    console.log("Entry found for update:", entry);
  } catch (err) {
    console.error("Error while finding entry for update:", err);
    const error = new HttpError(
      "Something went wrong, could not update entry.",
      500
    );
    return next(error);
  }

  if (!entry) {
    console.log("No entry found to update.");
    return next(
      new HttpError("Could not find an entry for the provided id.", 404)
    );
  }

  entry.headline = headline;
  entry.journalText = journalText;
  console.log("Entry after applying new values (before save):", entry);

  try {
    await entry.save();
    console.log("✅ Entry updated and saved.");
  } catch (err) {
    console.error("Error while saving updated entry:", err);
    const error = new HttpError(
      "Something went wrong, could not update entry.",
      500
    );
    return next(error);
  }

  res.status(200).json({ entry: entry.toObject({ getters: true }) });
};

// DELETE /api/journal/:pid
const deleteEntry = async (req, res, next) => {
  console.log("=== DELETE ENTRY ===");
  const entryId = req.params.pid;
  console.log("Entry id to delete:", entryId);

  let entry;
  try {
    entry = await Journal.findById(entryId);
    console.log("Entry found for deletion:", entry);
  } catch (err) {
    console.error("Error while finding entry for deletion:", err);
    const error = new HttpError(
      "Something went wrong, could not delete entry.",
      500
    );
    return next(error);
  }

  if (!entry) {
    console.log("No entry found with this id to delete.");
    return next(new HttpError("Could not find entry for this id.", 404));
  }

  try {
    await entry.deleteOne();
    console.log("✅ Entry deleted from database.");
  } catch (err) {
    console.error("Error while deleting entry:", err);
    const error = new HttpError(
      "Something went wrong, could not delete entry.",
      500
    );
    return next(error);
  }

  res.status(200).json({ message: "Deleted entry." });
};

exports.getEntryById = getEntryById;
exports.getEntriesByUserId = getEntriesByUserId;
exports.createEntry = createEntry;
exports.updateEntry = updateEntry;
exports.deleteEntry = deleteEntry;
