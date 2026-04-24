import dotenv from "dotenv";
dotenv.config({
    path: "./.env",
});
import app from "./app.js";
import connectDB from "./db/index.js";

import logger from "./utils/logger.js";


const port = process.env.PORT || 3000

connectDB().then(() => {
    app.listen(port, () => {
        logger.info(`example app listening on port http://localhost:${port}`);
    })
})
.catch((error) => {
    logger.error("MongoDB connection error", error);
    process.exit(1);
});