import * as fs from "fs/promises";
import path from "path";
import yamlFront from "yaml-front-matter";
import { marked } from "marked";
import DOMPurify from "isomorphic-dompurify";
import Ajv from "ajv";
import blogSchema from "../schemas/blog-entry.schema.json" with { type: "json" };
import * as prettier from "prettier";

// Default directories and file locations

const DEFAULT_BLOG_INPUT_DIRECTORY = path.basename("./blogs");
const HTML_TEMPLATE = path.resolve("./src/template.html");
const DESTINATION_FOLDER = path.resolve("./public/blog-pages/");
const BLOG_DATA = path.resolve("./src/blog-data.json");

// Markdown data output

type MarkdownData = {
    json: any;
    fileName: string;
    htmlBody: string;
};

// Compile blog schema

const ajv = new Ajv();
const validate = ajv.compile(blogSchema);

// Accepts directory from command line

let blog_directory = path.basename(
    process.argv[2] || DEFAULT_BLOG_INPUT_DIRECTORY
);

// Creates the destination folder if it is not available

await fs.mkdir(DESTINATION_FOLDER, { recursive: true });

const stats = await fs.stat(blog_directory);

if (!stats.isDirectory()) {
    console.log(`${blog_directory} is not a directory.`);
    process.exit(1);
}

function replacementMap(markdownData: MarkdownData): Map<string, string> {
    return new Map([
        ["<body></body>", `<body>${markdownData.htmlBody}</body>`],
        ["<title>Blog</title>", `<title>${markdownData.json.title}</title>`],
    ]);
}

function addContent(htmlDocument: string, markdownData: MarkdownData): string {
    let result = htmlDocument;

    replacementMap(markdownData).forEach((value, key) => {
        result = result.replace(key, value);
    });

    return result;
}

async function convertMarkdown(inputPath: string) {
    const content = await fs.readFile(inputPath, { encoding: "utf8" });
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
    };
}

async function copyAndFillTemplate(markdownData: any) {
    const DESTINATION = path.join(
        DESTINATION_FOLDER,
        `${markdownData.fileName}.html`
    );

    await fs.copyFile(HTML_TEMPLATE, DESTINATION);

    let destinationContents = (
        await fs.readFile(DESTINATION, {
            encoding: "utf8",
        })
    ).toString();

    destinationContents = addContent(destinationContents, markdownData);
    destinationContents = await prettier.format(destinationContents, {
        parser: "html",
        tabWidth: 4,
        semi: true,
    });

    await fs.writeFile(DESTINATION, destinationContents, {
        encoding: "utf8",
    });
}

let i = 0;
let markdownMetadataOutput: object[] = [];

async function traverseBlogs(directory: string) {
    const files = await fs.readdir(directory, { withFileTypes: true });

    for (const file of files) {
        const fullPath = path.join(directory, file.name);
        if (file.isDirectory()) {
            traverseBlogs(fullPath);
        } else {
            console.log(`${i}: ${fullPath}`);

            const markdownData = await convertMarkdown(fullPath);
            await copyAndFillTemplate(markdownData);

            let markdownMetadata = markdownData.json as any;

            delete markdownMetadata.__content;
            markdownMetadata.contentURL = `./public/blog-pages/${markdownData.fileName}.html`;

            markdownMetadataOutput.push(markdownMetadata);
            i++;
        }
    }
}

await traverseBlogs(blog_directory);

let prettierfiedMarkdownMetadataOutput = await prettier.format(
    JSON.stringify(markdownMetadataOutput),
    { tabWidth: 4, semi: true, parser: "json" }
);

await fs.writeFile(BLOG_DATA, prettierfiedMarkdownMetadataOutput, {
    encoding: "utf8",
});
