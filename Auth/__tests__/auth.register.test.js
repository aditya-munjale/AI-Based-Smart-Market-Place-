const request = require("supertest");
const app = require("../src/app");
const connectDB = require("../src/db/db");
const mongoose = require("mongoose");

require("dotenv").config();
jest.setTimeout(30000);

// Mock the RabbitMQ broker so it doesn't try to connect during tests
jest.mock("../src/broker/broker.js", () => ({
  publishToQueue: jest.fn().mockResolvedValue(true),
}));

describe("POST /api/auth/register", () => {
  beforeAll(async () => {
    // connectDB uses process.env.MONGO_URI set in setup.js
    await connectDB();
  });

  beforeAll(async () => {
    await connectDB();
  });

  afterEach(async () => {
    // Clear out data to prevent duplicate key errors between tests
    const collections = mongoose.connection.collections;
    for (const key in collections) {
      await collections[key].deleteMany({});
    }
  });

  afterAll(async () => {
    await mongoose.connection.close();
  });

  it("creates a user and returns 201 with user (no password)", async () => {
    const res = await request(app)
      .post("/api/auth/register")
      .send({
        username: "john_doe",
        email: "john@example.com",
        password: "Secret123!",
        fullName: { firstName: "John", lastName: "Doe" },
      });

    expect(res.status).toBe(201);
    expect(res.body.user).toBeDefined();
    expect(res.body.user.username).toBe("john_doe");
    expect(res.body.user.email).toBe("john@example.com");
    expect(res.body.user.password).toBeUndefined();
  });

  it("rejects duplicate username/email with 409", async () => {
    const payload = {
      username: "dupuser",
      email: "dup@example.com",
      password: "Secret123!",
      fullName: { firstName: "Dup", lastName: "User" },
    };

    await request(app).post("/api/auth/register").send(payload).expect(201);
    const res = await request(app).post("/api/auth/register").send(payload);

    expect(res.status).toBe(409);
  });

  it("validates missing fields with 400", async () => {
    const res = await request(app).post("/api/auth/register").send({});
    expect(res.status).toBe(400);
  });
});
