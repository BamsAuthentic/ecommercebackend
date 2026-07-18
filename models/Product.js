const mongoose = require("mongoose");

const slugify = (text) =>
  text
    .toString()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "")
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/(^-|-$)/g, "");

const productSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, "Le nom du produit est requis"],
      trim: true,
    },
    slug: {
      type: String,
      unique: true,
    },
    description: {
      type: String,
      required: [true, "La description est requise"],
    },
    price: {
      type: Number,
      required: [true, "Le prix est requis"],
      min: 0,
    },
    oldPrice: {
      type: Number,
      min: 0,
    },
    image: {
      type: String,
      required: [true, "L'image est requise"],
    },
    category: {
      type: String,
      required: [true, "La catégorie est requise"],
      trim: true,
    },
    stock: {
      type: Number,
      required: true,
      default: 0,
      min: 0,
    },
    rating: {
      type: Number,
      default: 4.5,
      min: 0,
      max: 5,
    },
    reviews: {
      type: Number,
      default: 0,
      min: 0,
    },
    badge: {
      type: String,
      enum: ["new", "promo", "best", null],
      default: null,
    },
  },
  { timestamps: true }
);

productSchema.pre("save", async function () {
  if (this.slug) {
    return;
  }

  const base = slugify(this.name);
  let slug = base;
  let counter = 1;

  while (await this.constructor.exists({ slug })) {
    slug = `${base}-${counter++}`;
  }

  this.slug = slug;
});

module.exports = mongoose.model("Product", productSchema);
