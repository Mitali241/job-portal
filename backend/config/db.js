import mongoose from "mongoose";

const connectDB = async () => {
  try {
    console.log("Attempting to connect to MongoDB...");
    const conn = await mongoose.connect(process.env.MONGO_URI, {
      serverSelectionTimeoutMS: 5000,
      family: 4,
    });
    console.log(`MongoDB Connected: ${conn.connection.host}`);
    return true;
  } catch (error) {
    console.error("!!! MongoDB Connection Error !!!");
    console.error(`Message: ${error.message}`);
    console.error("Tip: Check your IP whitelist in MongoDB Atlas and your MONGO_URI in .env");
    return false;
  }
};

export default connectDB;
