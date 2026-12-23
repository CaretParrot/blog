import { BlogEntryElement } from "./components/blog-entry.ts";
import { BlogDatabaseElement } from "./components/blog-database.ts";
import { BlogSearchElement } from "./components/blog-search.ts";
import { type BlogEntry } from "./blog-entry.ts";

/**
 * Adds an event listener to a search bar to filter for blog entries.
 * Sets up the search range limit for the blog search entries.
 *
 * @param blogSearch The blog search element to apply the search listener.
 * @param blogEntries The list of blog entries to filter.
 */
export function addSearchListener(
    blogSearch: BlogSearchElement,
    blogEntries: BlogEntryElement[],
    bufferDialog: HTMLDialogElement
) {
    blogSearch.minDate = blogEntries[blogEntries.length - 1].datePublished;
    blogSearch.maxDate = blogEntries[0].datePublished;
    blogSearch.startDate = blogSearch.minDate;
    blogSearch.endDate = blogSearch.maxDate;

    blogSearch.resultsCount = applyFilters(
        blogSearch,
        blogEntries,
        bufferDialog
    );

    blogSearch.oninput = () => {
        blogSearch.resultsCount = applyFilters(
            blogSearch,
            blogEntries,
            bufferDialog
        );
    };
}

/**
 * Applies all filters to the blog entries.
 * This includes a string match and a date range match.
 * Date range match will not run if either date is invalid.
 *
 * @param blogSearch The blog search element to apply filters to.
 * @param blogEntries The list of blog entries to apply filters to.
 * @returns
 */
function applyFilters(
    blogSearch: BlogSearchElement,
    blogEntries: BlogEntryElement[],
    bufferDialog: HTMLDialogElement
): number {
    let finalResultsCount = 0;

    bufferDialog.showModal();

    for (let i = 0; i < blogEntries.length; i++) {
        if (
            containsQuery(blogEntries[i], blogSearch.query, false) &&
            isInDateRange(
                blogEntries[i],
                blogSearch.startDate,
                blogSearch.endDate
            )
        ) {
            blogEntries[i].style.display = "grid";
            finalResultsCount++;
        } else {
            blogEntries[i].style.display = "none";
        }
    }

    bufferDialog.close();

    return finalResultsCount;
}

function containsQuery(
    blogEntry: BlogEntryElement,
    query: string,
    caseSensitive: boolean = false
): boolean {
    return (
        (caseSensitive &&
            (blogEntry.title.includes(query) ||
                blogEntry.description.includes(query))) ||
        (!caseSensitive &&
            (blogEntry.title.toLowerCase().includes(query.toLowerCase()) ||
                blogEntry.description
                    .toLowerCase()
                    .includes(query.toLowerCase())))
    );
}

function isInDateRange(
    blogEntry: BlogEntryElement,
    startDate: Date,
    endDate: Date
): boolean {
    return (
        blogEntry.datePublished.getUTCDate() >= startDate.getUTCDate() &&
        blogEntry.datePublished.getUTCDate() <= endDate.getUTCDate()
    );
}

/**
 *
 * Creates a blog entry element.
 * Function does not append elements to the DOM, since all entries are sorted after creation.
 *
 * @param blogsJSON
 * @param i
 * @returns
 */
function createBlogEntry(blogsJSON: BlogEntry[], i: number): BlogEntryElement {
    let newBlog = document.createElement("blog-entry");

    newBlog.title = blogsJSON[i].title;
    newBlog.description = blogsJSON[i].description;
    newBlog.imageURL = blogsJSON[i].imageURL;
    newBlog.datePublished = new Date(blogsJSON[i].datePublished);
    newBlog.tags = blogsJSON[i].tags;
    newBlog.contentURL = blogsJSON[i].contentURL;

    return newBlog;
}

export function createBufferDialog(): HTMLDialogElement {
    let bufferDialog = document.createElement("dialog");

    bufferDialog.innerHTML = "Processing query...";

    return bufferDialog;
}

/**
 *
 * Creates a list of blog entry elements from the input data.
 * Blogs are automatically sorted by date published.
 *
 * @param blogs
 * @param database
 */
export function generateBlogs(
    blogs: BlogEntry[],
    database: BlogDatabaseElement
): BlogEntryElement[] {
    let blogElements: BlogEntryElement[] = [];

    for (let i = 0; i < blogs.length; i++) {
        // Creates a blog entry and adds it to the list

        blogElements.push(createBlogEntry(blogs, i));
    }

    // Sorts the blogs by date published

    blogElements.sort(
        (a, b) => b.datePublished.getTime() - a.datePublished.getTime()
    );

    database.entryCount = blogs.length;

    return blogElements;
}
