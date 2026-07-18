const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

jest.mock("../utils/sendEmail");

let app;
let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongoServer.getUri();
  process.env.JWT_SECRET = "test_jwt_secret";
  process.env.JWT_EXPIRES_IN = "7d";
  process.env.CLIENT_URL = "http://localhost:5173";

  app = require("../server");

  await mongoose.connect(process.env.MONGODB_URI);
});

afterAll(async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.connection.close();
  await mongoServer.stop();
  delete require.cache[require.resolve("../server")];
});

afterEach(async () => {
  const collections = mongoose.connection.collections;
  for (const key in collections) {
    await collections[key].deleteMany({});
  }
});

describe("Auth API", () => {
  const userData = {
    name: "Test User",
    email: "test@example.com",
    password: "password123",
  };

  describe("POST /api/auth/register", () => {
    it("devrait créer un compte et retourner un token", async () => {
      const res = await request(app).post("/api/auth/register").send(userData);

      expect(res.status).toBe(201);
      expect(res.body).toHaveProperty("token");
      expect(res.body.name).toBe("Test User");
      expect(res.body.email).toBe("test@example.com");
      expect(res.body.role).toBe("client");
    });

    it("devrait refuser un email déjà utilisé", async () => {
      await request(app).post("/api/auth/register").send(userData);
      const res = await request(app).post("/api/auth/register").send(userData);

      expect(res.status).toBe(400);
      expect(res.body.message).toMatch(/existe déjà/i);
    });

    it("devrait valider les champs requis", async () => {
      const res = await request(app).post("/api/auth/register").send({});

      expect(res.status).toBe(400);
    });
  });

  describe("POST /api/auth/login", () => {
    beforeEach(async () => {
      await request(app).post("/api/auth/register").send(userData);
    });

    it("devrait connecter un utilisateur et retourner un token", async () => {
      const res = await request(app).post("/api/auth/login").send({
        email: userData.email,
        password: userData.password,
      });

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("token");
    });

    it("devrait refuser un mauvais mot de passe", async () => {
      const res = await request(app).post("/api/auth/login").send({
        email: userData.email,
        password: "wrongpassword",
      });

      expect(res.status).toBe(401);
    });

    it("devrait refuser un email inconnu", async () => {
      const res = await request(app).post("/api/auth/login").send({
        email: "unknown@example.com",
        password: userData.password,
      });

      expect(res.status).toBe(401);
    });
  });

  describe("GET /api/auth/profile", () => {
    let token;

    beforeEach(async () => {
      const res = await request(app).post("/api/auth/register").send(userData);
      token = res.body.token;
    });

    it("devrait retourner le profil de l'utilisateur connecté", async () => {
      const res = await request(app)
        .get("/api/auth/profile")
        .set("Authorization", `Bearer ${token}`);

      expect(res.status).toBe(200);
      expect(res.body.name).toBe("Test User");
      expect(res.body.email).toBe("test@example.com");
    });

    it("devrait refuser l'accès sans token", async () => {
      const res = await request(app).get("/api/auth/profile");

      expect(res.status).toBe(401);
    });
  });

  describe("POST /api/auth/forgot-password", () => {
    beforeEach(async () => {
      await request(app).post("/api/auth/register").send(userData);
    });

    it("devrait envoyer un email de réinitialisation", async () => {
      const res = await request(app)
        .post("/api/auth/forgot-password")
        .send({ email: userData.email });

      expect(res.status).toBe(200);
      expect(res.body.message).toMatch(/email.*réinitialisation/i);
    });

    it("devrait retourner une erreur pour un email inconnu", async () => {
      const res = await request(app)
        .post("/api/auth/forgot-password")
        .send({ email: "inconnu@example.com" });

      expect(res.status).toBe(404);
    });
  });
});
