import * as fs from "fs/promises";
import path from "path";
import yamlFront from "yaml-front-matter";
import { marked } from "marked";
import DOMPurify from "isomorphic-dompurify";
import Ajv from "ajv";
import blogSchema from "../schemas/blog-entry.schema.json" with { type: "json" };
import * as prettier from "prettier";
import { type BlogEntry, type BlogMetadata } from "../src/blog-entry.ts";

// Default directories and file locations

const DEFAULT_BLOG_INPUT_DIRECTORY = path.basename("./blogs");
const DESTINATION_FOLDER = path.resolve("./public/blog-pages/");
const BLOG_DATA = path.resolve("./src/blog-data.json");

const MAIN_TEMPLATE = path.resolve("./templates/main.html");
const HEADER_TEMPLATE = path.resolve("./templates/header.html");
const FOOTER_TEMPLATE = path.resolve("./templates/footer.html");

// Markdown data output

type MarkdownData = {
    json: BlogMetadata;
    fileName: string;
    htmlBody: string;
};

// Compile blog schema

const ajv = new Ajv();
const validate = ajv.compile<BlogMetadata>(blogSchema);

// Accepts directory from command line

let blog_directory = path.basename(
    process.argv[2] || DEFAULT_BLOG_INPUT_DIRECTORY
);

// Clears the destination folder if it is available

await fs.rm(DESTINATION_FOLDER, { recursive: true, force: true }).catch();
await fs.mkdir(DESTINATION_FOLDER, { recursive: true });

// Checks if the blog directory is a directory

const stats = await fs.stat(blog_directory);

if (!stats.isDirectory()) {
    console.log(`${blog_directory} is not a directory.`);
    process.exit(1);
}

const headerHTML = await fs.readFile(HEADER_TEMPLATE, { encoding: "utf8" });
const footerHTML = await fs.readFile(FOOTER_TEMPLATE, { encoding: "utf8" });

/**
 * Returns a map used to replace elements in the template with the corresponding content.
 *
 * @param markdownData The markdown data, expressed as the json, fileName, and htmlBody
 * @returns A map to be used in a replace string command
 */
function replacementMap(markdownData: MarkdownData): Map<string, string> {
    return new Map([
        [
            "<body></body>",
            `<body><button onclick="window.history.back();" style="text-decoration: none; background-color: var(--background);">&lt--</button><header></header>${markdownData.htmlBody}<footer></footer></body>`,
        ],
        ["<title>Blog</title>", `<title>${markdownData.json.title}</title>`],
        [
            `<meta name="description" />`,
            `<meta name="description" content="${markdownData.json.description}" />`,
        ],
        ["<header></header>", headerHTML],
        ["<footer></footer>", footerHTML],
    ]);
}

/**
 * Converts the Markdown, returning the metadata json, the fileName, and the HTML result.
 *
 * @param inputPath The file containing the Markdown to convert.
 * @returns The markdown json, fileName, and html to use
 */
async function convertMarkdown(inputPath: string): Promise<MarkdownData> {
    const content = await fs.readFile(inputPath);
    let json = yamlFront.safeLoadFront(content);

    if (!validate(json)) {
        console.log(validate.errors);
        process.exit(1);
    }

    const htmlBody = DOMPurify.sanitize(await marked(json.__content));

    return {
        json: json,
        fileName: path.basename(inputPath, path.extname(inputPath)),
        htmlBody: htmlBody,
    } as MarkdownData;
}

/**
 * Copies the template into the public folder, replacing templates in the HTML with the
 * cooresponding content. Automatically applies Prettier formatting.
 *
 * @param markdownData The markdown data used to generate the new HTML file and populate it.
 */
async function createHTML(markdownData: MarkdownData) {
    const DESTINATION = path.join(
        DESTINATION_FOLDER,
        `${markdownData.fileName}.html`
    );

    await fs.copyFile(MAIN_TEMPLATE, DESTINATION);

    let destinationContents = await fs.readFile(DESTINATION, {
        encoding: "utf8",
    });

    replacementMap(markdownData).forEach((value, key) => {
        destinationContents = destinationContents.replace(key, value);
    });

    destinationContents = await prettier.format(destinationContents, {
        parser: "html",
        tabWidth: 4,
        semi: true,
    });

    await fs.writeFile(DESTINATION, destinationContents);
}

let i = 0;
let markdownMetadataOutput: BlogEntry[] = [];

/**
 * Recursively traverses the input directory. Converts any Markdown files and writes the output to
 * the public folder. Cleans the metadata and pushes it into an array to be written, supplying the
 * homepage with the correct information.
 *
 * @param directory Directory to start traversal from.
 */
async function traverseBlogs(directory: string) {
    const files = await fs.readdir(directory, { withFileTypes: true });

    for (const file of files) {
        const fullPath = path.join(directory, file.name);

        if (file.isDirectory()) {
            traverseBlogs(fullPath);
        } else {
            if (path.extname(file.name) !== ".md") {
                continue;
            }

            console.log(`${i}: ${fullPath}`);

            const markdownData = await convertMarkdown(fullPath);
            await createHTML(markdownData);

            let markdownMetadata = markdownData.json as any;

            delete markdownMetadata.__content;
            markdownMetadata.contentURL = `./blog-pages/${markdownData.fileName}.html`;

            markdownMetadataOutput.push(markdownMetadata as BlogEntry);
            i++;
        }
    }
}

await traverseBlogs(blog_directory);

// Adds prettier to the JSON metatadata.

let prettierfiedMarkdownMetadataOutput = await prettier.format(
    JSON.stringify(markdownMetadataOutput),
    { tabWidth: 4, semi: true, parser: "json" }
);

await fs.writeFile(BLOG_DATA, prettierfiedMarkdownMetadataOutput);

if (i === 0) {
    console.log("Compilation completed. No .md files detected.");
} else {
    console.log("Compilation completed.");
}
