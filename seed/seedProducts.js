require("dotenv").config();
const mongoose = require("mongoose");
const Product = require("../models/Product");

const products = [
  {
    slug: "body-manches-longues-bio",
    name: "Body manches longues coton bio",
    category: "vetements",
    price: 9500,
    oldPrice: 12900,
    rating: 4.8,
    reviews: 132,
    badge: "promo",
    stock: 40,
    image: "https://picsum.photos/seed/baby-body-1/600/600",
    description:
      "Body doux en coton biologique certifié, pressions faciles pour un change rapide. Existe en plusieurs coloris pastel.",
  },
  {
    slug: "pyjama-molleton-etoiles",
    name: "Pyjama molleton motif étoiles",
    category: "vetements",
    price: 14500,
    rating: 4.6,
    reviews: 87,
    badge: "new",
    stock: 25,
    image: "https://picsum.photos/seed/baby-pyjama-2/600/600",
    description:
      "Pyjama chaud et confortable en molleton, idéal pour les nuits fraîches. Fermeture zippée anti-pince peau.",
  },
  {
    slug: "lait-infantile-bio-2",
    name: "Lait infantile bio 2ème âge",
    category: "alimentation",
    price: 12500,
    rating: 4.7,
    reviews: 210,
    badge: "best",
    stock: 60,
    image: "https://picsum.photos/seed/baby-milk-3/600/600",
    description:
      "Lait de suite biologique, enrichi en fer et acides gras essentiels pour accompagner la croissance de bébé.",
  },
  {
    slug: "petits-pots-legumes-bio",
    name: "Assortiment petits pots légumes bio",
    category: "alimentation",
    price: 6500,
    rating: 4.5,
    reviews: 64,
    stock: 50,
    image: "https://picsum.photos/seed/baby-food-4/600/600",
    description:
      "Lot de 6 petits pots de légumes bio mixés, sans sucres ni sel ajoutés, dès 4 mois.",
  },
  {
    slug: "poussette-3-en-1-citadine",
    name: "Poussette 3-en-1 citadine",
    category: "puericulture",
    price: 229000,
    oldPrice: 279000,
    rating: 4.9,
    reviews: 58,
    badge: "promo",
    stock: 8,
    image: "https://picsum.photos/seed/baby-stroller-5/600/600",
    description:
      "Poussette compacte et légère avec nacelle, cosy-siège auto et châssis pliable en une main.",
  },
  {
    slug: "chaise-haute-evolutive",
    name: "Chaise haute évolutive",
    category: "puericulture",
    price: 84500,
    rating: 4.6,
    reviews: 94,
    stock: 15,
    image: "https://picsum.photos/seed/baby-chair-6/600/600",
    description:
      "Chaise haute réglable en hauteur qui accompagne bébé de 6 mois à 5 ans, plateau amovible lavable.",
  },
  {
    slug: "berceau-cododo",
    name: "Berceau cododo ajustable",
    category: "puericulture",
    price: 104500,
    rating: 4.7,
    reviews: 41,
    badge: "new",
    stock: 12,
    image: "https://picsum.photos/seed/baby-crib-7/600/600",
    description:
      "Berceau cododo à fixer au lit parental, matelas respirant inclus, hauteur réglable sur 9 positions.",
  },
  {
    slug: "doudou-lapin-musical",
    name: "Doudou lapin musical",
    category: "jouets",
    price: 11000,
    rating: 4.8,
    reviews: 176,
    badge: "best",
    stock: 45,
    image: "https://picsum.photos/seed/baby-toy-8/600/600",
    description:
      "Peluche douce avec boîte à musique intégrée, berceuses apaisantes pour accompagner l'endormissement.",
  },
  {
    slug: "tapis-eveil-arche-jeux",
    name: "Tapis d'éveil avec arche de jeux",
    category: "jouets",
    price: 26000,
    rating: 4.5,
    reviews: 72,
    stock: 20,
    image: "https://picsum.photos/seed/baby-mat-9/600/600",
    description:
      "Tapis d'éveil matelassé avec arche amovible et jouets suspendus pour stimuler la motricité de bébé.",
  },
  {
    slug: "gel-lavant-tete-corps",
    name: "Gel lavant tête et corps hypoallergénique",
    category: "hygiene",
    price: 4900,
    rating: 4.7,
    reviews: 145,
    stock: 70,
    image: "https://picsum.photos/seed/baby-wash-10/600/600",
    description:
      "Formule ultra-douce testée sous contrôle dermatologique et pédiatrique, sans savon ni parfum allergisant.",
  },
  {
    slug: "lingettes-eau-99-pourcent",
    name: "Lingettes à l'eau 99% (lot de 6)",
    category: "hygiene",
    price: 8500,
    rating: 4.6,
    reviews: 203,
    badge: "best",
    stock: 55,
    image: "https://picsum.photos/seed/baby-wipes-11/600/600",
    description:
      "Lingettes composées à 99% d'eau, sans alcool ni parabène, idéales pour la peau sensible des nouveau-nés.",
  },
  {
    slug: "barriere-securite-escalier",
    name: "Barrière de sécurité escalier",
    category: "securite",
    price: 29500,
    rating: 4.4,
    reviews: 38,
    stock: 18,
    image: "https://picsum.photos/seed/baby-gate-12/600/600",
    description:
      "Barrière robuste à pression, ouverture une main, s'installe sans perçage dans la plupart des embrasures.",
  },
  {
    slug: "moniteur-audio-video-bebe",
    name: "Moniteur audio-vidéo bébé",
    category: "securite",
    price: 59000,
    oldPrice: 72000,
    rating: 4.8,
    reviews: 121,
    badge: "promo",
    stock: 10,
    image: "https://picsum.photos/seed/baby-monitor-13/600/600",
    description:
      "Babyphone vidéo avec vision nocturne, portée 300m, écran 4.3 pouces et détection de température.",
  },
  {
    slug: "cache-prises-lot-20",
    name: "Cache-prises de sécurité (lot de 20)",
    category: "securite",
    price: 4500,
    rating: 4.3,
    reviews: 55,
    stock: 60,
    image: "https://picsum.photos/seed/baby-plug-14/600/600",
    description:
      "Protège efficacement les prises électriques, pose facile sans outil, invisible une fois installé.",
  },
  {
    slug: "combinaison-hiver-capuche",
    name: "Combinaison hiver à capuche",
    category: "vetements",
    price: 23000,
    rating: 4.6,
    reviews: 49,
    stock: 22,
    image: "https://picsum.photos/seed/baby-suit-15/600/600",
    description:
      "Combinaison chaude et imperméable, doublure polaire, idéale pour les sorties hivernales en poussette.",
  },
  {
    slug: "coffret-biberons-anti-coliques",
    name: "Coffret biberons anti-coliques",
    category: "alimentation",
    price: 16500,
    rating: 4.7,
    reviews: 98,
    badge: "new",
    stock: 30,
    image: "https://picsum.photos/seed/baby-bottle-16/600/600",
    description:
      "Lot de 3 biberons avec système de valve anti-colique, tétines à débit progressif dès la naissance.",
  },
];

async function seed() {
  await mongoose.connect(process.env.MONGODB_URI);
  console.log(`Connecté à ${mongoose.connection.name}`);

  let created = 0;
  let updated = 0;

  for (const data of products) {
    const result = await Product.findOneAndUpdate(
      { slug: data.slug },
      { $set: data },
      { upsert: true, returnDocument: "after", setDefaultsOnInsert: true, rawResult: true }
    );

    if (result.lastErrorObject?.updatedExisting) {
      updated++;
    } else {
      created++;
    }
  }

  console.log(`Terminé : ${created} produit(s) créé(s), ${updated} mis à jour.`);
  await mongoose.disconnect();
}

seed().catch((error) => {
  console.error("Erreur pendant le seed :", error.message);
  process.exit(1);
});
