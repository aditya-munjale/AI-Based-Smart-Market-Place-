const request = require("supertest");
const mongoose = require("mongoose");
const app = require("../src/app");
const connectDB = require("../src/db/db");
const userModel = require("../src/models/user.model");
const bcrypt = require("bcryptjs");

require("dotenv").config();
jest.setTimeout(30000);

describe("POST /api/auth/login", () => {
  // 1. Connect before any tests run
  beforeAll(async () => {
    await connectDB();
  });

  // 2. Clean up the database between each test to prevent duplicate key errors
  afterEach(async () => {
    const collections = mongoose.connection.collections;
    for (const key in collections) {
      const collection = collections[key];
      await collection.deleteMany({});
    }
  });

  // 3. Disconnect Mongoose after all tests are done to prevent open handles
  afterAll(async () => {
    await mongoose.connection.close();
  });

  it("logs in with correct credentials and returns 200 with user and sets cookie", async () => {
    // Seed a user
    const password = "Secret123!";
    const hash = await bcrypt.hash(password, 10);
    await userModel.create({
      username: "jane_doe",
      email: "jane@example.com",
      password: hash,
      fullName: { firstName: "Jane", lastName: "Doe" },
    });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "jane@example.com", password });

    expect(res.status).toBe(200);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.email).toBe("jane@example.com");

    const setCookie = res.headers["set-cookie"];
    expect(setCookie).toBeDefined();
    expect(setCookie.join(";")).toMatch(/token=/);
  });

  it("rejects wrong password with 401", async () => {
    const password = "Secret123!";
    const hash = await bcrypt.hash(password, 10);
    await userModel.create({
      username: "jack_smith",
      email: "jack@example.com",
      password: hash,
      fullName: { firstName: "Jack", lastName: "Smith" },
    });

    const res = await request(app)
      .post("/api/auth/login")
      .send({ email: "jack@example.com", password: "WrongPass1!" });

    expect(res.status).toBe(401);
    expect(res.body.message).toBe("Invalid credentials");
  });

  it("validates missing fields with 400", async () => {
    const res = await request(app).post("/api/auth/login").send({});

    expect(res.status).toBe(400);
    expect(res.body.errors).toBeDefined();
  });
});
