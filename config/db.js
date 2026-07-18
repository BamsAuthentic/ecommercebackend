const mongoose = require("mongoose");

async function connectDB() {
  try {
    const conn = await mongoose.connect(process.env.MONGODB_URI);
    console.log(`MongoDB connecté : ${conn.connection.host}/${conn.connection.name}`);
  } catch (error) {
    console.error(`Erreur de connexion MongoDB : ${error.message}`);
    process.exit(1);
  }
}

mongoose.connection.on("disconnected", () => {
  console.warn("MongoDB déconnecté");
});

mongoose.connection.on("error", (error) => {
  console.error(`Erreur MongoDB : ${error.message}`);
});

module.exports = connectDB;
