const mongoose = require("mongoose");
const Product = require("../models/Product");

const getProducts = async (req, res) => {
  try {
    const page = Number(req.query.page) || 1;
    const limit = Number(req.query.limit) || 12;
    const skip = (page - 1) * limit;

    const filter = {};

    if (req.query.category) {
      filter.category = req.query.category;
    }

    if (req.query.search) {
      filter.name = { $regex: req.query.search, $options: "i" };
    }

    const [products, total] = await Promise.all([
      Product.find(filter).sort({ createdAt: -1 }).skip(skip).limit(limit),
      Product.countDocuments(filter),
    ]);

    res.json({
      products,
      page,
      pages: Math.ceil(total / limit) || 1,
      total,
    });
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

// Accepte soit un ObjectId Mongo (usage admin), soit un slug (usage boutique publique)
const getProductById = async (req, res) => {
  try {
    const { id } = req.params;
    const isObjectId = mongoose.Types.ObjectId.isValid(id);

    const product = isObjectId
      ? await Product.findById(id)
      : await Product.findOne({ slug: id });

    if (!product) {
      return res.status(404).json({ message: "Produit introuvable" });
    }

    res.json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createProduct = async (req, res) => {
  try {
    const { name, description, price, oldPrice, image, category, stock, rating, reviews, badge } =
      req.body;

    if (!name || !description || price === undefined || !image || !category) {
      return res.status(400).json({ message: "Merci de renseigner tous les champs requis" });
    }

    const product = await Product.create({
      name,
      description,
      price,
      oldPrice,
      image,
      category,
      stock,
      rating,
      reviews,
      badge,
    });

    res.status(201).json(product);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const updateProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Produit introuvable" });
    }

    const { name, description, price, oldPrice, image, category, stock, rating, reviews, badge } =
      req.body;

    product.name = name ?? product.name;
    product.description = description ?? product.description;
    product.price = price ?? product.price;
    product.oldPrice = oldPrice ?? product.oldPrice;
    product.image = image ?? product.image;
    product.category = category ?? product.category;
    product.stock = stock ?? product.stock;
    product.rating = rating ?? product.rating;
    product.reviews = reviews ?? product.reviews;
    product.badge = badge ?? product.badge;

    const updatedProduct = await product.save();

    res.json(updatedProduct);
  } catch (error) {
    if (error.kind === "ObjectId") {
      return res.status(404).json({ message: "Produit introuvable" });
    }
    res.status(500).json({ message: error.message });
  }
};

const deleteProduct = async (req, res) => {
  try {
    const product = await Product.findById(req.params.id);

    if (!product) {
      return res.status(404).json({ message: "Produit introuvable" });
    }

    await product.deleteOne();

    res.json({ message: "Produit supprimé" });
  } catch (error) {
    if (error.kind === "ObjectId") {
      return res.status(404).json({ message: "Produit introuvable" });
    }
    res.status(500).json({ message: error.message });
  }
};

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};
