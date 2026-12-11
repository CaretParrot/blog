import * as fs from "fs/promises";
import { pipeline } from "node:stream/promises";
import path from "path";
import yamlFront from "yaml-front-matter";
import { marked } from "marked";
import DOMPurify from "isomorphic-dompurify";
import Ajv from "ajv";
import blogSchema from "../schemas/blog-entry.schema.json" with { type: "json" };

const DEFAULT_BLOG_INPUT_DIRECTORY = path.basename("./blogs");
const HTML_TEMPLATE = path.resolve("./src/template.html");
const DESTINATION_FOLDER = path.resolve("./src/blog-pages");

const ajv = new Ajv();
const validate = ajv.compile(blogSchema);

let blog_directory = path.basename(
    process.argv[2] || DEFAULT_BLOG_INPUT_DIRECTORY
);

const stats = await fs.stat(blog_directory);

if (!stats.isDirectory()) {
    console.log(`${blog_directory} is not a directory.`);
    process.exit(1);
}

async function convertMarkdown(path: string) {
    const content = await fs.readFile(path, { encoding: "utf8" });
    let json = yamlFront.safeLoadFront(content);

    if (!validate(json)) {
        console.log(validate.errors);
        process.exit(1);
    }

    const htmlBody = DOMPurify.sanitize(await marked(json.__content));

    return { json: json, htmlBody: htmlBody };
}

let i = 0;

async function traverseBlogs(directory: string) {
    const files = await fs.readdir(directory, { withFileTypes: true });

    for (const file of files) {
        const fullPath = path.join(directory, file.name);
        if (file.isDirectory()) {
            traverseBlogs(fullPath);
        } else {
            console.log(`${i}: ${fullPath}`);

            const markdownData = await convertMarkdown(fullPath);

            const DESTINATION_NAME = path.basename(
                fullPath,
                path.extname(fullPath)
            );

            const DESTINATION = path.join(
                DESTINATION_FOLDER,
                `${DESTINATION_NAME}.html`
            );

            await fs.copyFile(HTML_TEMPLATE, DESTINATION);

            let destinationContents = (
                await fs.readFile(DESTINATION, {
                    encoding: "utf8",
                })
            ).toString();

            destinationContents = destinationContents
                .replace(
                    "<body></body>",
                    `<body>${markdownData.htmlBody}</body>`
                )
                .replace(
                    "<title>Blog</title>",
                    `<title>${markdownData.json.title}</title>`
                );

            await fs.writeFile(DESTINATION, destinationContents, {
                encoding: "utf8",
            });

            i++;
        }
    }
}

await traverseBlogs(blog_directory);