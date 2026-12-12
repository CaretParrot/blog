import { generateBlogs, addSearchListener } from "./blog-lib";
import blogData from "./blog-data.json" with { type: "json" };

// Scaffolds the blog site with no custom settings

let database = document.createElement("blog-database");
let searchBar = document.createElement("blog-search");

database.appendChild(searchBar);

let blogElements = await generateBlogs(blogData, database);

for (let i = 0; i < blogElements.length; i++) {
    database.appendChild(blogElements[i]);
}

addSearchListener(searchBar, blogElements);

document.body.appendChild(database);
