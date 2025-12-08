const mongoose = require("mongoose");


const url =
  process.env.MONGO_URI ||
  process.env.mongo_uri ||
  "mongodb://localhost:27017/movies";

const getConnection = async () => {
  try {
    if (!process.env.MONGO_URI && process.env.NODE_ENV === "production") {
      console.warn(
        "⚠️  No se encontró MONGO_URI en las variables de entorno. Usando fallback."
      );
    }
    await mongoose.connect(url, {
      useNewUrlParser: true,
      useUnifiedTopology: true,
    });
    console.log("✅ Conexión a MongoDB establecida correctamente");
  } catch (error) {
    console.error("❌ Error conectando a MongoDB:", error);
    process.exit(1);
  }
};

module.exports = {
  getConnection,
};
