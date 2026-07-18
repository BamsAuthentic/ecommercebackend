const request = require("supertest");
const mongoose = require("mongoose");
const { MongoMemoryServer } = require("mongodb-memory-server");

jest.mock("../utils/sendEmail");

let app;
let mongoServer;
let adminToken;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  process.env.MONGODB_URI = mongoServer.getUri();
  process.env.JWT_SECRET = "test_jwt_secret";
  process.env.JWT_EXPIRES_IN = "7d";
  process.env.CLIENT_URL = "http://localhost:5173";

  app = require("../server");

  await mongoose.connect(process.env.MONGODB_URI);

  const User = require("../models/User");
  const jwt = require("jsonwebtoken");
  const admin = await User.create({
    name: "Admin",
    email: "admin@test.com",
    password: "admin123",
    role: "admin",
  });
  adminToken = jwt.sign({ id: admin._id }, process.env.JWT_SECRET);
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
    if (key !== "users") {
      await collections[key].deleteMany({});
    }
  }
});

describe("Products API", () => {
  const productData = {
    name: "Body coton bio",
    description: "Body en coton biologique pour bébé",
    price: 7500,
    image: "/images/products/body.jpg",
    category: "vetements",
    stock: 50,
    rating: 4.5,
    reviews: 0,
  };

  describe("GET /api/products", () => {
    it("devrait retourner une liste vide au début", async () => {
      const res = await request(app).get("/api/products");
      expect(res.status).toBe(200);
      expect(res.body.products).toEqual([]);
      expect(res.body.total).toBe(0);
    });

    it("devrait retourner les produits après création", async () => {
      await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(productData);

      const res = await request(app).get("/api/products");
      expect(res.status).toBe(200);
      expect(res.body.products.length).toBe(1);
      expect(res.body.products[0].name).toBe("Body coton bio");
    });
  });

  describe("POST /api/products", () => {
    it("devrait créer un produit (admin)", async () => {
      const res = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(productData);

      expect(res.status).toBe(201);
      expect(res.body.name).toBe("Body coton bio");
      expect(res.body.slug).toBe("body-coton-bio");
    });

    it("devrait refuser la création sans token admin", async () => {
      const res = await request(app)
        .post("/api/products")
        .send(productData);

      expect(res.status).toBe(401);
    });
  });

  describe("GET /api/products/:id", () => {
    let productId;

    beforeEach(async () => {
      const res = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(productData);
      productId = res.body._id;
    });

    it("devrait trouver un produit par son ID", async () => {
      const res = await request(app).get(`/api/products/${productId}`);
      expect(res.status).toBe(200);
      expect(res.body.name).toBe("Body coton bio");
    });

    it("devrait trouver un produit par son slug", async () => {
      const res = await request(app).get("/api/products/body-coton-bio");
      expect(res.status).toBe(200);
      expect(res.body.name).toBe("Body coton bio");
    });
  });

  describe("PUT /api/products/:id", () => {
    let productId;

    beforeEach(async () => {
      const res = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(productData);
      productId = res.body._id;
    });

    it("devrait mettre à jour un produit", async () => {
      const res = await request(app)
        .put(`/api/products/${productId}`)
        .set("Authorization", `Bearer ${adminToken}`)
        .send({ price: 6500 });

      expect(res.status).toBe(200);
      expect(res.body.price).toBe(6500);
    });
  });

  describe("DELETE /api/products/:id", () => {
    let productId;

    beforeEach(async () => {
      const res = await request(app)
        .post("/api/products")
        .set("Authorization", `Bearer ${adminToken}`)
        .send(productData);
      productId = res.body._id;
    });

    it("devrait supprimer un produit", async () => {
      const res = await request(app)
        .delete(`/api/products/${productId}`)
        .set("Authorization", `Bearer ${adminToken}`);

      expect(res.status).toBe(200);
      expect(res.body.message).toMatch(/supprimé/i);
    });
  });
});
