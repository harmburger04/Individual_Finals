const { v7: uuid } = require("uuid");
const { validationResult } = require("express-validator");

const HttpError = require("../models/http-error");
const User = require("../models/user");

const getUsers = async (req, res, next) => {
  let users;
  try {
    users = await User.find({}, "-password");
  } catch (err) {
    const error = new HttpError(
      "Fetching users failed, please try again later.",
      500
    );
    return next(error);
  }
  res.json({ users: users.map((user) => user.toObject({ getters: true })) });
};

const signup = async (req, res, next) => {
  console.log("=== SIGNUP REQUEST ===");
  console.log("Request body:", req.body);
  
  const errors = validationResult(req);
  if (!errors.isEmpty()) {
    console.log("Validation errors:", errors.array());
    return next(
      new HttpError("Invalid inputs passed, please check your data.", 422)
    );
  }
  
  const { firstName, lastName, email, password, mobileNumber } = req.body;
  
  console.log("Extracted fields:", { firstName, lastName, email, mobileNumber });

  let existingUser;
  try {
    existingUser = await User.findOne({ email: email });
    console.log("Existing user check:", existingUser ? "User found" : "No existing user");
  } catch (err) {
    console.error("Database error during user lookup:", err);
    const error = new HttpError(
      "Signing up failed, please try again later.",
      500
    );
    return next(error);
  }

  if (existingUser) {
    console.log("User already exists with email:", email);
    const error = new HttpError(
      "User exists already, please login instead.",
      422
    );
    return next(error);
  }

  const createdUser = new User({
    firstName,
    lastName,
    email,
    password,
    mobileNumber,
    image: "https://img.freepik.com/free-vector/user-circles-set_78370-4704.jpg?semt=ais_incoming&w=740&q=80",
    places: []
  });

  console.log("Created user object:", {
    firstName: createdUser.firstName,
    lastName: createdUser.lastName,
    email: createdUser.email,
    mobileNumber: createdUser.mobileNumber
  });

  try {
    await createdUser.save();
    console.log("✅ User saved to database successfully");
  } catch (err) {
    console.error("--- SIGNUP FAILED ---", err);
    const error = new HttpError("Signing up failed, please try again.", 500);
    return next(error);
  }

  console.log("Returning success response");
  res.status(201).json({ 
    user: createdUser.toObject({ getters: true }),
    userId: createdUser.id,
    email: createdUser.email,
    firstName: createdUser.firstName,
    lastName: createdUser.lastName
  });
};

const login = async (req, res, next) => {
  console.log("=== LOGIN ATTEMPT ===");
  console.log("Request body:", req.body);
  
  const { email, password } = req.body;
  
  console.log("Extracted email:", email);
  console.log("Password provided:", password ? "Yes" : "No");

  let existingUser;

  try {
    console.log("Querying database for user with email:", email);
    existingUser = await User.findOne({ email: email });
    console.log("Database query result:", existingUser ? "User found" : "User NOT found");
    
    if (existingUser) {
      console.log("Found user:", {
        id: existingUser.id,
        email: existingUser.email,
        firstName: existingUser.firstName,
        lastName: existingUser.lastName
      });
    }
  } catch (err) {
    console.error("Database error during login:", err);
    const error = new HttpError(
      "Logging in failed, please try again later.",
      500
    );
    return next(error);
  }

  if (!existingUser || existingUser.password !== password) {
    console.log("❌ Login failed - Invalid credentials");
    console.log("User exists:", !!existingUser);
    console.log("Password match:", existingUser ? existingUser.password === password : "N/A");
    
    const error = new HttpError(
      "Invalid credentials, could not log you in.",
      401
    );
    return next(error);
  }

  console.log("✅ Login successful for user:", existingUser.email);
  res.json({
    message: "Logged in!",
    userId: existingUser.id,
    email: existingUser.email,
    firstName: existingUser.firstName,
    lastName: existingUser.lastName
  });
};

exports.getUsers = getUsers;
exports.signup = signup;
exports.login = login;