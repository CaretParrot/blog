import * as fs from "fs/promises";
import path from "path";

const DESTINATION_FOLDER = path.resolve("./public/blog-pages/");
const BLOG_DATA = path.resolve("./src/blog-data.json");

await fs.rm(DESTINATION_FOLDER, { recursive: true, force: true });
await fs.writeFile(BLOG_DATA, "[]");
