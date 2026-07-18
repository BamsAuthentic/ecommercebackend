const Review = require("../models/Review");
const Product = require("../models/Product");

const getProductReviews = async (req, res) => {
  try {
    const reviews = await Review.find({ product: req.params.productId })
      .populate("user", "name")
      .sort({ createdAt: -1 });

    res.json(reviews);
  } catch (error) {
    res.status(500).json({ message: error.message });
  }
};

const createReview = async (req, res) => {
  try {
    const { rating, title, comment } = req.body;
    const { productId } = req.params;

    if (!rating || !comment) {
      return res.status(400).json({ message: "La note et le commentaire sont requis" });
    }

    const product = await Product.findById(productId);

    if (!product) {
      return res.status(404).json({ message: "Produit introuvable" });
    }

    const existingReview = await Review.findOne({
      product: productId,
      user: req.user._id,
    });

    if (existingReview) {
      return res.status(400).json({ message: "Vous avez déjà donné un avis sur ce produit" });
    }

    const review = await Review.create({
      product: productId,
      user: req.user._id,
      name: req.user.name,
      rating,
      title,
      comment,
    });

    const reviews = await Review.find({ product: productId });
    const totalRating = reviews.reduce((sum, r) => sum + r.rating, 0);
    const averageRating = Math.round((totalRating / reviews.length) * 10) / 10;

    product.rating = averageRating;
    product.reviews = reviews.length;
    await product.save();

    await review.populate("user", "name");

    res.status(201).json(review);
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ message: "Vous avez déjà donné un avis sur ce produit" });
    }
    res.status(500).json({ message: error.message });
  }
};

module.exports = { getProductReviews, createReview };
